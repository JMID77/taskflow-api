import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { OrganizationContextService, OrganizationScope } from '../organizations/organization-context.service';
import { OrganizationMembership, OrganizationRole } from '../organizations/entities/organization-membership.entity';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { ResponseTaskDto } from './dto/response-task.dto';
import { TaskMapper } from './dto/task.mapper';
import { Task } from './entities/task.entity';
import { User } from '../users/entities/user.entity';
import { Project } from '../projects/entities/project.entity';
import { ProjectMember } from '../projects/entities/project-member.entity';

const TASK_RELATIONS = {
  owner: { organizationMemberships: { organization: true } },
  project: {
    manager: { organizationMemberships: { organization: true } },
    organization: true,
  },
} as const;

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task) private readonly taskRepo: Repository<Task>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Project) private readonly projectRepo: Repository<Project>,
    @InjectRepository(OrganizationMembership)
    private readonly membershipRepo: Repository<OrganizationMembership>,
    @InjectRepository(ProjectMember)
    private readonly projectMemberRepo: Repository<ProjectMember>,
    private readonly organizationContext: OrganizationContextService,
  ) {}

  async findAll(user: User, organizationId?: string): Promise<ResponseTaskDto[]> {
    const scope = await this.organizationContext.resolve(user, organizationId);
    const query = this.taskRepo
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.owner', 'owner')
      .leftJoinAndSelect('task.project', 'project')
      .leftJoinAndSelect('project.manager', 'manager')
      .leftJoinAndSelect('project.organization', 'organization')
      .where('organization.id = :organizationId', { organizationId: scope.organization.id })
      .orderBy('task.title', 'ASC');

    if (scope.role === OrganizationRole.MANAGER) {
      query.andWhere('manager.id = :userId', { userId: user.id });
    } else if (scope.role === OrganizationRole.MEMBER) {
      query.andWhere('owner.id = :userId', { userId: user.id });
    }

    return TaskMapper.toResponses(await query.getMany());
  }

  async findById(user: User, id: number, organizationId?: string): Promise<ResponseTaskDto> {
    return TaskMapper.toResponse(await this.getAuthorizedOrFail(user, id, organizationId, 'view'));
  }

  async create(user: User, dto: CreateTaskDto, organizationId?: string): Promise<ResponseTaskDto> {
    const scope = await this.organizationContext.resolve(user, organizationId);
    if (scope.role === OrganizationRole.MEMBER) {
      throw new ForbiddenException('Members cannot create tasks.');
    }

    const { ownerId, projectId, ...fields } = dto;
    const project = await this.resolveProject(user, projectId, scope);
    const assignee = await this.resolveAssignee(ownerId, scope, project);

    try {
      const saved = await this.taskRepo.save(
        this.taskRepo.create({ ...fields, owner: assignee, project }),
      );
      return TaskMapper.toResponse(await this.getEntityByIdOrFail(saved.id));
    } catch (error) {
      this.rethrowIfDuplicate(error);
      throw error;
    }
  }

  async update(
    user: User,
    id: number,
    dto: UpdateTaskDto,
    organizationId?: string,
  ): Promise<ResponseTaskDto> {
    const task = await this.getAuthorizedOrFail(user, id, organizationId, 'update');
    const scope = await this.organizationContext.resolve(user, organizationId);
    const { ownerId, projectId, ...fields } = dto;

    const touchesStructure =
      fields.title !== undefined || ownerId !== undefined || projectId !== undefined;
    if (touchesStructure && scope.role === OrganizationRole.MEMBER) {
      throw new BadRequestException(
        'You cannot change the title, the assignee or the project of this task.',
      );
    }

    const project =
      projectId !== undefined
        ? await this.resolveProject(user, projectId, scope)
        : task.project;
    const owner =
      ownerId !== undefined || (projectId !== undefined && task.owner)
        ? await this.resolveAssignee(ownerId ?? Number(task.owner?.id), scope, project)
        : task.owner;

    this.taskRepo.merge(task, fields);
    task.project = project;
    task.owner = owner;

    try {
      await this.taskRepo.save(task);
    } catch (error) {
      this.rethrowIfDuplicate(error);
      throw error;
    }
    return TaskMapper.toResponse(await this.getEntityByIdOrFail(id));
  }

  async remove(user: User, id: number, organizationId?: string): Promise<void> {
    await this.taskRepo.remove(await this.getAuthorizedOrFail(user, id, organizationId, 'delete'));
  }

  private async getEntityByIdOrFail(id: number): Promise<Task> {
    const task = await this.taskRepo.findOne({ where: { id }, relations: TASK_RELATIONS });
    if (!task) throw new NotFoundException(`Task id ${id} not found.`);
    return task;
  }

  private async getAuthorizedOrFail(
    user: User,
    id: number,
    organizationId: string | undefined,
    ability: 'view' | 'update' | 'delete',
  ): Promise<Task> {
    const scope = await this.organizationContext.resolve(user, organizationId);
    const task = await this.getEntityByIdOrFail(id);
    if (Number(task.project.organization.id) !== Number(scope.organization.id)) {
      throw new NotFoundException(`Task id ${id} not found.`);
    }

    const isOwner = scope.role === OrganizationRole.OWNER || scope.role === 'SYSTEM';
    const isManager =
      scope.role === OrganizationRole.MANAGER &&
      Number(task.project.manager.id) === Number(user.id);
    const isAssignee =
      scope.role === OrganizationRole.MEMBER &&
      Number(task.owner?.id) === Number(user.id);
    const canAccess =
      isOwner ||
      isManager ||
      (ability !== 'delete' && isAssignee);
    if (!canAccess) throw new NotFoundException(`Task id ${id} not found.`);
    return task;
  }

  private async resolveProject(
    user: User,
    projectId: number,
    scope: OrganizationScope,
  ): Promise<Project> {
    const project = await this.projectRepo.findOne({
      where: { id: projectId, organization: { id: scope.organization.id } },
      relations: { manager: true, organization: true },
    });
    if (!project) throw new NotFoundException(`Project id ${projectId} not found.`);

    if (
      scope.role === OrganizationRole.MANAGER &&
      Number(project.manager.id) !== Number(user.id)
    ) {
      throw new NotFoundException(`Project id ${projectId} not found.`);
    }
    return project;
  }

  private async resolveAssignee(
    ownerId: number,
    scope: OrganizationScope,
    project: Project,
  ): Promise<User> {
    const membership = await this.membershipRepo.findOne({
      where: {
        user: { id: ownerId },
        organization: { id: scope.organization.id },
      },
      relations: { user: true },
    });
    if (!membership) throw new NotFoundException(`User id ${ownerId} not found.`);
    if (membership.role !== OrganizationRole.MEMBER) {
      throw new BadRequestException('The assignee must have the MEMBER role in this organization.');
    }

    const exists = await this.projectMemberRepo.existsBy({
      project: { id: project.id },
      user: { id: ownerId },
    });
    if (!exists) {
      await this.projectMemberRepo.save(
        this.projectMemberRepo.create({ project, user: membership.user }),
      );
    }
    return membership.user;
  }

  private rethrowIfDuplicate(error: unknown): void {
    if (error instanceof QueryFailedError && (error.driverError as { code?: string })?.code === '23505') {
      throw new ConflictException('A task with this title already exists in this project.');
    }
  }
}
