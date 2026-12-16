import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { OrganizationContextService, OrganizationScope } from '../organizations/organization-context.service';
import { OrganizationMembership, OrganizationRole } from '../organizations/entities/organization-membership.entity';
import { ProjectMember } from '../projects/entities/project-member.entity';
import { Project } from '../projects/entities/project.entity';
import { Task } from '../tasks/entities/task.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UserMapper } from './dto/user.mapper';
import { ResponseUserDto } from './dto/response-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PasswordHasher } from '@nestjs/authentication';
import { User, UserRole, UserSystemRole } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(OrganizationMembership)
    private readonly membershipRepo: Repository<OrganizationMembership>,
    @InjectRepository(Project) private readonly projectRepo: Repository<Project>,
    @InjectRepository(Task) private readonly taskRepo: Repository<Task>,
    private readonly passwordHasher: PasswordHasher,
    private readonly organizationContext: OrganizationContextService,
    private readonly dataSource: DataSource,
  ) {}

  async findAll(user: User, organizationId?: string): Promise<ResponseUserDto[]> {
    const scope = await this.organizationContext.resolve(user, organizationId);
    this.assertCanListUsers(scope);

    const roles =
      scope.role === OrganizationRole.MANAGER
        ? [OrganizationRole.MEMBER]
        : [OrganizationRole.OWNER, OrganizationRole.MANAGER, OrganizationRole.MEMBER];
    const memberships = await this.membershipRepo.find({
      where: {
        organization: { id: scope.organization.id },
        role: In(roles),
      },
      relations: { user: true },
      order: { user: { email: 'ASC' } },
    });

    return memberships.map((membership) =>
      UserMapper.toResponse(membership.user, membership.role),
    );
  }

  async findById(user: User, id: number, organizationId?: string): Promise<ResponseUserDto> {
    const scope = await this.organizationContext.resolve(user, organizationId);
    this.assertCanListUsers(scope);
    const membership = await this.getMembershipOrFail(id, scope);

    if (
      scope.role === OrganizationRole.MANAGER &&
      membership.role !== OrganizationRole.MEMBER
    ) {
      throw new NotFoundException(`User id ${id} not found.`);
    }

    return UserMapper.toResponse(membership.user, membership.role);
  }

  async findForAuthentication(id: number): Promise<User | null> {
    return this.userRepo.findOne({ where: { id } });
  }

  async create(
    actor: User,
    dto: CreateUserDto,
    organizationId?: string,
  ): Promise<ResponseUserDto> {
    const scope = await this.organizationContext.resolve(actor, organizationId);
    this.assertCanManageUsers(scope);
    if (dto.role === UserRole.ADMIN) {
      throw new BadRequestException('Platform-level roles cannot be assigned through this endpoint.');
    }
    if (await this.userRepo.existsBy({ email: dto.email })) {
      throw new ConflictException({ message: `The email '${dto.email}' is already used.`, field: 'email' });
    }

    const passwordHash = await this.passwordHasher.hash(dto.passwordHash);
    const user = UserMapper.toEntity(dto);
    user.passwordHash = passwordHash;
    user.systemRole = UserSystemRole.USER;
    user.emailVerifiedAt = new Date();
    user.emailVerified = true;
    const role =
      dto.role === UserRole.MANAGER ? OrganizationRole.MANAGER : OrganizationRole.MEMBER;

    return this.dataSource.transaction(async (manager) => {
      const savedUser = await manager.getRepository(User).save(user);
      await manager.getRepository(OrganizationMembership).save(
        manager.getRepository(OrganizationMembership).create({
          organization: scope.organization,
          user: savedUser,
          role,
        }),
      );
      return UserMapper.toResponse(savedUser, role);
    });
  }

  async update(
    actor: User,
    id: number,
    dto: UpdateUserDto,
    organizationId?: string,
  ): Promise<ResponseUserDto> {
    const scope = await this.organizationContext.resolve(actor, organizationId);
    this.assertCanManageUsers(scope);
    if (dto.role === UserRole.ADMIN) {
      throw new BadRequestException('Platform-level roles cannot be assigned through this endpoint.');
    }

    const membership = await this.getMembershipOrFail(id, scope);
    if (dto.role && membership.role === OrganizationRole.OWNER) {
      throw new BadRequestException('An OWNER cannot be changed through this endpoint.');
    }
    if (
      dto.role === UserRole.MEMBER &&
      membership.role === OrganizationRole.MANAGER &&
      (await this.hasManagedProjects(id, scope))
    ) {
      throw new ConflictException('Reassign the manager’s projects before changing this role.');
    }
    if (
      dto.role === UserRole.MANAGER &&
      membership.role === OrganizationRole.MEMBER &&
      (await this.hasAssignedTasks(id, scope))
    ) {
      throw new ConflictException('Reassign the member’s tasks before changing this role.');
    }

    return this.dataSource.transaction(async (manager) => {
      const userRepo = manager.getRepository(User);
      const membershipRepo = manager.getRepository(OrganizationMembership);
      const { role, ...userFields } = dto;
      const updatedUser = userRepo.merge(membership.user, userFields);
      const savedUser = await userRepo.save(updatedUser);

      if (role !== undefined) {
        membership.role =
          role === UserRole.MANAGER ? OrganizationRole.MANAGER : OrganizationRole.MEMBER;
        await membershipRepo.save(membership);
      }

      return UserMapper.toResponse(savedUser, membership.role);
    });
  }

  async remove(actor: User, id: number, organizationId?: string): Promise<void> {
    const scope = await this.organizationContext.resolve(actor, organizationId);
    this.assertCanManageUsers(scope);
    const membership = await this.getMembershipOrFail(id, scope);

    if (await this.hasManagedProjects(id, scope)) {
      throw new ConflictException('Reassign the user’s projects before removing the organization membership.');
    }
    if (await this.hasAssignedTasks(id, scope)) {
      throw new ConflictException('Reassign the user’s tasks before removing the organization membership.');
    }

    if (membership.role === OrganizationRole.OWNER) {
      const ownerCount = await this.membershipRepo.count({
        where: {
          organization: { id: scope.organization.id },
          role: OrganizationRole.OWNER,
        },
      });
      if (ownerCount <= 1) {
        throw new ConflictException('An organization must retain at least one OWNER.');
      }
    }

    await this.dataSource.transaction(async (manager) => {
      await manager
        .createQueryBuilder()
        .delete()
        .from(ProjectMember)
        .where('"user_id" = :userId', { userId: id })
        .andWhere(
          '"project_id" IN (SELECT "id" FROM "projects" WHERE "organization_id" = :organizationId)',
          { organizationId: scope.organization.id },
        )
        .execute();
      await manager.getRepository(OrganizationMembership).delete({ id: membership.id });
    });
  }

  async migratePlaintextPasswords(): Promise<void> {
    const users = await this.userRepo
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .getMany();

    for (const user of users) {
      try {
        if (user.passwordHash) {
          const isAlreadyHashed = user.passwordHash.startsWith('$scrypt$ln=');
          if (!isAlreadyHashed) {
            user.passwordHash = await this.passwordHasher.hash(user.passwordHash);
            user.emailVerifiedAt = new Date();
            user.emailVerified = true;
            await this.userRepo.save(user);
          }
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        console.log(`ERROR >> ${user.id} - ${message}`);
      }
    }
  }

  private assertCanListUsers(scope: OrganizationScope): void {
    if (
      scope.role !== OrganizationRole.OWNER &&
      scope.role !== OrganizationRole.MANAGER &&
      scope.role !== 'SYSTEM'
    ) {
      throw new ForbiddenException('Members cannot browse organization users.');
    }
  }

  private assertCanManageUsers(scope: OrganizationScope): void {
    if (scope.role !== OrganizationRole.OWNER && scope.role !== 'SYSTEM') {
      throw new ForbiddenException('Only an OWNER can manage organization users.');
    }
  }

  private async getMembershipOrFail(
    userId: number,
    scope: OrganizationScope,
  ): Promise<OrganizationMembership> {
    const membership = await this.membershipRepo.findOne({
      where: {
        user: { id: userId },
        organization: { id: scope.organization.id },
      },
      relations: { user: true, organization: true },
    });
    if (!membership) throw new NotFoundException(`User id ${userId} not found.`);
    return membership;
  }

  private async hasManagedProjects(userId: number, scope: OrganizationScope): Promise<boolean> {
    return this.projectRepo.existsBy({
      organization: { id: scope.organization.id },
      manager: { id: userId },
    });
  }

  private async hasAssignedTasks(userId: number, scope: OrganizationScope): Promise<boolean> {
    const count = await this.taskRepo
      .createQueryBuilder('task')
      .innerJoin('task.project', 'project')
      .where('project.organization_id = :organizationId', {
        organizationId: scope.organization.id,
      })
      .andWhere('task.owner_id = :userId', { userId })
      .getCount();
    return count > 0;
  }
}
