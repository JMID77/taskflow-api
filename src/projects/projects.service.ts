import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, Repository } from 'typeorm';
import { OrganizationContextService, OrganizationScope } from '../organizations/organization-context.service';
import { OrganizationMembership, OrganizationRole } from '../organizations/entities/organization-membership.entity';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { Project } from './entities/project.entity';
import { ResponseProjectDto } from './dto/response-project';
import { ProjectMapper } from './dto/project.mapper';
import { User } from '../users/entities/user.entity';
import { ProjectMember } from './entities/project-member.entity';
import { CreateProjectMemberDto } from './dto/create-project-member.dto';

const PROJECT_RELATIONS = {
  manager: { organizationMemberships: { organization: true } },
  organization: true,
} as const;

const PROJECT_DETAILS_RELATIONS = {
  ...PROJECT_RELATIONS,
  members: { user: { organizationMemberships: { organization: true } } },
} as const;

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project) private readonly projectRepo: Repository<Project>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(OrganizationMembership)
    private readonly membershipRepo: Repository<OrganizationMembership>,
    @InjectRepository(ProjectMember)
    private readonly projectMemberRepo: Repository<ProjectMember>,
    private readonly organizationContext: OrganizationContextService,
  ) {}

  async findAll(user: User, organizationId?: string): Promise<ResponseProjectDto[]> {
    const scope = await this.organizationContext.resolve(user, organizationId);
    if (scope.role === OrganizationRole.MEMBER) return [];

    const projects = await this.projectRepo.find({
      where: {
        organization: { id: scope.organization.id },
        ...(scope.role === OrganizationRole.MANAGER ? { manager: { id: user.id } } : {}),
      },
      order: { name: 'ASC' },
      relations: PROJECT_RELATIONS,
    });
    return ProjectMapper.toResponses(projects);
  }

  async findById(user: User, id: number, organizationId?: string): Promise<ResponseProjectDto> {
    const { project } = await this.getAuthorizedOrFail(user, id, organizationId, true);
    return ProjectMapper.toResponse(project);
  }

  async create(user: User, dto: CreateProjectDto, organizationId?: string): Promise<ResponseProjectDto> {
    const scope = await this.organizationContext.resolve(user, organizationId);
    if (scope.role === OrganizationRole.MEMBER) {
      throw new ForbiddenException('Members cannot create projects.');
    }

    const managerId = await this.resolveManagerId(user, scope, dto.managerId);
    await this.assertNameAvailable(dto.name, scope, managerId);

    const project = this.projectRepo.create({
      name: dto.name,
      organization: scope.organization,
      manager: { id: managerId },
    });
    const saved = await this.projectRepo.save(project);
    return ProjectMapper.toResponse(await this.getEntityByIdOrFail(saved.id, true));
  }

  async update(
    user: User,
    id: number,
    dto: UpdateProjectDto,
    organizationId?: string,
  ): Promise<ResponseProjectDto> {
    const { project, scope } = await this.getAuthorizedOrFail(user, id, organizationId);
    const { managerId, ...fields } = dto;

    if (
      managerId !== undefined &&
      scope.role !== OrganizationRole.OWNER &&
      scope.role !== 'SYSTEM'
    ) {
      throw new ForbiddenException('Only organization owners can reassign project managers.');
    }

    const currentManagerId = Number(project.manager.id);
    const newManagerId =
      managerId !== undefined
        ? await this.resolveManagerId(user, scope, managerId)
        : currentManagerId;
    const newName = fields.name ?? project.name;

    if (newManagerId !== currentManagerId || newName !== project.name) {
      await this.assertNameAvailable(newName, scope, newManagerId);
    }

    const changes: DeepPartial<Project> = { ...fields };
    if (managerId !== undefined) changes.manager = { id: newManagerId };
    await this.projectRepo.save(this.projectRepo.merge(project, changes));
    return ProjectMapper.toResponse(await this.getEntityByIdOrFail(id, true));
  }

  async remove(user: User, id: number, organizationId?: string): Promise<void> {
    const { project } = await this.getAuthorizedOrFail(user, id, organizationId);
    await this.projectRepo.remove(project);
  }

  async addMember(
    user: User,
    projectId: number,
    dto: CreateProjectMemberDto,
    organizationId?: string,
  ): Promise<{ projectId: string; userId: string }> {
    const scope = await this.organizationContext.resolve(user, organizationId);
    if (scope.role === OrganizationRole.MEMBER) {
      throw new ForbiddenException('Members cannot add project members.');
    }

    const project = await this.projectRepo.findOne({
      where: { id: projectId, organization: { id: scope.organization.id } },
      relations: { manager: true },
    });
    if (
      !project ||
      (scope.role === OrganizationRole.MANAGER &&
        Number(project.manager.id) !== Number(user.id))
    ) {
      throw new NotFoundException(`Project id ${projectId} not found.`);
    }

    const membership = await this.membershipRepo.findOne({
      where: {
        user: { id: dto.userId },
        organization: { id: scope.organization.id },
      },
      relations: { user: true },
    });
    if (!membership || membership.role !== OrganizationRole.MEMBER) {
      throw new NotFoundException('An organization member with this id was not found.');
    }
    if (
      await this.projectMemberRepo.existsBy({
        project: { id: project.id },
        user: { id: membership.user.id },
      })
    ) {
      throw new ConflictException('This user is already a member of the project.');
    }

    await this.projectMemberRepo.save(
      this.projectMemberRepo.create({ project, user: membership.user }),
    );
    return { projectId: String(project.id), userId: String(membership.user.id) };
  }

  private async getEntityByIdOrFail(id: number, includeMembers = false): Promise<Project> {
    const project = await this.projectRepo.findOne({
      where: { id },
      relations: includeMembers ? PROJECT_DETAILS_RELATIONS : PROJECT_RELATIONS,
    });
    if (!project) throw new NotFoundException(`Project id ${id} not found.`);
    return project;
  }

  private async getAuthorizedOrFail(
    user: User,
    id: number,
    organizationId?: string,
    includeMembers = false,
  ): Promise<{ project: Project; scope: OrganizationScope }> {
    const scope = await this.organizationContext.resolve(user, organizationId);
    const project = await this.getEntityByIdOrFail(id, includeMembers);

    if (Number(project.organization.id) !== Number(scope.organization.id)) {
      throw new NotFoundException(`Project id ${id} not found.`);
    }

    const canAccess =
      scope.role === OrganizationRole.OWNER ||
      scope.role === 'SYSTEM' ||
      (scope.role === OrganizationRole.MANAGER &&
        Number(project.manager.id) === Number(user.id));
    if (!canAccess) throw new NotFoundException(`Project id ${id} not found.`);

    return { project, scope };
  }

  private async resolveManagerId(
    user: User,
    scope: OrganizationScope,
    requestedId?: number,
  ): Promise<number> {
    if (scope.role === OrganizationRole.MANAGER) {
      if (requestedId !== undefined) {
        throw new BadRequestException('The project manager cannot be chosen.');
      }
      return Number(user.id);
    }

    if (requestedId === undefined) {
      throw new BadRequestException('The manager id is mandatory.');
    }

    const membership = await this.membershipRepo.findOne({
      where: {
        user: { id: requestedId },
        organization: { id: scope.organization.id },
      },
    });
    if (!membership || membership.role !== OrganizationRole.MANAGER) {
      throw new BadRequestException('The project manager must be a MANAGER in this organization.');
    }
    return requestedId;
  }

  private async assertNameAvailable(
    name: string,
    scope: OrganizationScope,
    managerId: number,
  ): Promise<void> {
    const taken = await this.projectRepo.existsBy({
      name,
      organization: { id: scope.organization.id },
      manager: { id: managerId },
    });
    if (taken) {
      throw new ConflictException(`The name '${name}' is already used by this manager.`);
    }
  }
}
