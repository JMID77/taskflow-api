import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, Repository } from 'typeorm';
import { Project } from './entities/project.entity';
import { ResponseProjectDto } from './dto/response-project';
import { ProjectMapper } from './dto/project.mapper';
import { User, UserRole } from '../users/entities/user.entity';
import { AuthorizationService } from '@nestjs/authorization';
import { ProjectPolicy } from './policy/project-policy';

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project) private readonly projectRepo: Repository<Project>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    private readonly authorizationService: AuthorizationService) { }

  async findAll(user: User): Promise<ResponseProjectDto[]> {
    const seesAll = await this.authorizationService.can(ProjectPolicy, 'viewAll', user);
    return ProjectMapper.toResponses(await this.projectRepo.find({
      where: seesAll ? {} : { manager: { id: user.id } },
      order: { name: "ASC" },
      relations: { manager: true }
    }));
  }

  async findById(user: User, id: number): Promise<ResponseProjectDto> {
    return ProjectMapper.toResponse(await this.getAuthorizedOrFail(user, id, 'view'));
  }

  async create(user: User, dto: CreateProjectDto): Promise<ResponseProjectDto> {
    const managerId = await this.resolveManagerId(user, dto.managerId);
    
    await this.assertNameAvailable(dto.name, managerId);
    const saved = await this.projectRepo.save(
      this.projectRepo.create({ ...ProjectMapper.toEntity(dto), manager: { id: managerId } }),
    );
    return ProjectMapper.toResponse(await this.getEntityByIdOrFail(saved.id));
  }

  async update(user: User, id: number, dto: UpdateProjectDto): Promise<ResponseProjectDto> {
    const project: Project = await this.getAuthorizedOrFail(user, id, 'update');
    const { managerId, ...fields } = dto;

    const currentManagerId = Number(project.manager.id);
    const newManagerId = managerId !== undefined
      ? await this.resolveManagerId(user, managerId)
      : currentManagerId;
    const newName = fields.name ?? project.name;

    // Le couple (nom, chef) change : il ne doit pas exister déjà
    if (newManagerId !== currentManagerId || newName !== project.name) {
      await this.assertNameAvailable(newName, newManagerId);
    }

    const changes: DeepPartial<Project> = { ...fields };
    if (managerId !== undefined) changes.manager = { id: newManagerId };
    await this.projectRepo.save(this.projectRepo.merge(project, changes));
    return ProjectMapper.toResponse(await this.getEntityByIdOrFail(id));
  }

  async remove(user: User, id: number): Promise<void> {
    await this.projectRepo.remove(await this.getAuthorizedOrFail(user, id, 'delete'));
  }


  private async getEntityByIdOrFail(id: number): Promise<Project> {
    return await this.projectRepo.findOne({ where: { id }, relations: { manager: true } }).then((entity) => {
      if (!entity) throw new NotFoundException(`Project id ${id} not found.`);
      return entity;
    });
  }

  private async getAuthorizedOrFail(user: User, id: number, ability: 'view' | 'update' | 'delete'): Promise<Project> {
    const project = await this.getEntityByIdOrFail(id);

    if (!project || !(await this.authorizationService.can(ProjectPolicy, ability, user, project))) {
      throw new NotFoundException(`Project id ${id} not found.`);
    }

    return project;
  }

  /** MANAGER : il est le chef, sans rien choisir. ADMIN : il doit désigner un MANAGER. */
  private async resolveManagerId(user: User, requestedId?: number) {
    const canAssign = await this.authorizationService.can(ProjectPolicy, 'assignManager', user);
    if (!canAssign) {
      if (requestedId !== undefined) {
        throw new BadRequestException('The project manager cannot be chosen.');
      }
      return Number(user.id);
    }
    if (requestedId === undefined) {
      throw new BadRequestException('The manager id is mandatory.');
    }
    const manager = await this.userRepo.findOne({ where: { id: requestedId } });
    if (!manager) throw new NotFoundException(`User id ${requestedId} not found.`);
    if (manager.role !== UserRole.MANAGER) {
      throw new BadRequestException('The project manager must have the MANAGER role.');
    }
    return requestedId;
  }

  private async assertNameAvailable(name: string, managerId: number): Promise<void> {
    const taken = await this.projectRepo.existsBy({ name, manager: { id: managerId } });
    if (taken) {
      throw new ConflictException(`The name '${name}' is already used by this manager.`);
    }
  }
}
