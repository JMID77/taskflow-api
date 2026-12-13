import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { AuthorizationService } from '@nestjs/authorization';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { ResponseTaskDto } from './dto/response-task.dto';
import { TaskMapper } from './dto/task.mapper';
import { Task } from './entities/task.entity';
import { User, UserRole } from '../users/entities/user.entity';
import { Project } from '../projects/entities/project.entity';
import { TaskPolicy } from './policy/task-policy';
import { sameId } from '../core/utils/same-id';

const TASK_RELATIONS = { owner: true, project: { manager: true } } as const;

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task) private readonly taskRepo: Repository<Task>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Project) private readonly projectRepo: Repository<Project>,
    private readonly authorizationService: AuthorizationService,
  ) {}

  async findAll(user: User): Promise<ResponseTaskDto[]> {
    const seesAll = await this.authorizationService.can(TaskPolicy, 'viewAll', user);

    const qb = this.taskRepo
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.owner', 'owner')
      .leftJoinAndSelect('task.project', 'project')
      .leftJoinAndSelect('project.manager', 'manager')
      .orderBy('task.title', 'ASC');

    if (!seesAll) {
      // MANAGER : tâches de ses projets ; MEMBER : tâches qui lui sont attribuées
      if (user.role === UserRole.MANAGER) qb.where('manager.id = :uid', { uid: user.id });
      else qb.where('owner.id = :uid', { uid: user.id });
    }

    return TaskMapper.toResponses(await qb.getMany());
  }

  async findById(user: User, id: number): Promise<ResponseTaskDto> {
    return TaskMapper.toResponse(await this.getAuthorizedOrFail(user, id, 'view'));
  }

  async create(user: User, dto: CreateTaskDto): Promise<ResponseTaskDto> {
    const { ownerId, projectId, ...fields } = dto;
    const project = await this.resolveProject(user, projectId);
    const assignee = await this.resolveAssignee(ownerId);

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

  async update(user: User, id: number, dto: UpdateTaskDto): Promise<ResponseTaskDto> {
    const task = await this.getAuthorizedOrFail(user, id, 'update');
    const { ownerId, projectId, ...fields } = dto;

    const touchesStructure = fields.title !== undefined || ownerId !== undefined || projectId !== undefined;
    if (touchesStructure && !(await this.authorizationService.can(TaskPolicy, 'updateStructure', user, task))) {
      throw new BadRequestException(`You cannot change the title, the assignee or the project of this task.`);
    }

    this.taskRepo.merge(task, fields);
    if (ownerId !== undefined) task.owner = await this.resolveAssignee(ownerId);
    if (projectId !== undefined) task.project = await this.resolveProject(user, projectId);

    try {
      await this.taskRepo.save(task);
    } catch (error) {
      this.rethrowIfDuplicate(error);
      throw error;
    }
    return TaskMapper.toResponse(await this.getEntityByIdOrFail(id));
  }

  async remove(user: User, id: number): Promise<void> {
    await this.taskRepo.remove(await this.getAuthorizedOrFail(user, id, 'delete'));
  }

  // --- utilitaires ---

  private async getEntityByIdOrFail(id: number): Promise<Task> {
    const task = await this.taskRepo.findOne({ where: { id }, relations: TASK_RELATIONS });
    if (!task) throw new NotFoundException(`Task id ${id} not found.`);
    return task;
  }

  // 404 (et non 403) si la tâche existe mais n'est pas accessible
  private async getAuthorizedOrFail(user: User, id: number, ability: 'view' | 'update' | 'delete'): Promise<Task> {
    const task = await this.getEntityByIdOrFail(id);
    if (!(await this.authorizationService.can(TaskPolicy, ability, user, task))) {
      throw new NotFoundException(`Task id ${id} not found.`);
    }
    return task;
  }

  /** ADMIN : n'importe quel projet. MANAGER : uniquement les siens (404 sinon). */
  private async resolveProject(user: User, projectId: number): Promise<Project> {
    const project = await this.projectRepo.findOne({ where: { id: projectId }, relations: { manager: true } });
    const anyProject = await this.authorizationService.can(TaskPolicy, 'useAnyProject', user);
    if (!project || (!anyProject && !sameId(project.manager?.id, user.id))) {
      throw new NotFoundException(`Project id ${projectId} not found.`);
    }
    return project;
  }

  /** L'assigné doit exister et avoir le rôle MEMBER. */
  private async resolveAssignee(ownerId: number): Promise<User> {
    const assignee = await this.userRepo.findOne({ where: { id: ownerId } });
    if (!assignee) throw new NotFoundException(`User id ${ownerId} not found.`);
    if (assignee.role !== UserRole.MEMBER) {
      throw new BadRequestException(`The assignee must have the MEMBER role.`);
    }
    return assignee;
  }

  private rethrowIfDuplicate(error: unknown): void {
    if (error instanceof QueryFailedError && (error.driverError as any)?.code === '23505') {
      throw new ConflictException(`A task with this title already exists in this project.`);
    }
  }
}