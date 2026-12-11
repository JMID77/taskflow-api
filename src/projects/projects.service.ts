import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Project } from './entities/project.entity';
import { ResponseProjectDto } from './dto/response-project';
import { ProjectMapper } from './dto/project.mapper';

@Injectable()
export class ProjectsService {
  constructor(@InjectRepository(Project) private readonly projectRepo: Repository<Project>) {}

  async findAll(): Promise<ResponseProjectDto[]> {
    return ProjectMapper.toResponses(await this.projectRepo.find({order: {name: "ASC"}, relations: {manager: true}}));
  }

  async findById(id: number): Promise<ResponseProjectDto> {
    const projet: Project = await this.getEntityByIdOrFail(id);

    if (!projet) throw new NotFoundException(`Project id ${id} not found.`);

    return ProjectMapper.toResponse(projet);
  }

  async create(dto: CreateProjectDto): Promise<ResponseProjectDto> {
    if (!dto.managerId) {
      throw new BadRequestException(`The manager id is mandatory.`);
    }

    if (dto.name) {
      const isNameTaken: boolean = await this.projectRepo.existsBy({name: dto.name});
      if (isNameTaken) throw new ConflictException(`The name '${dto.name}' is already used.`);
    } else {
      throw new BadRequestException(`The name is mandatory.`);
    }

    try {
      const projet: Project = this.projectRepo.create({
        ...ProjectMapper.toEntity(dto),
        manager: {id: dto.managerId}
      });
      const savedEntity = await this.projectRepo.save(projet);
      const completeEntity = await this.getEntityByIdOrFail(savedEntity.id);

      return ProjectMapper.toResponse(completeEntity);
    } catch (error) {
      throw new NotFoundException(`The manager id ${dto.managerId} was not found or assignment failed.`)
    }
  }

  async update(id: number, dto: UpdateProjectDto): Promise<ResponseProjectDto> {
    if (!dto.managerId) {
      throw new BadRequestException(`The manager id is mandatory.`);
    }

    try {
      const project: Project = await this.getEntityByIdOrFail(id);

      if (!project) throw new NotFoundException(`Project id ${id} not found.`);

      const updateEntity = this.projectRepo.merge(project, {
        ...dto,
        manager: {id: dto.managerId}
      });

      const savedEntity = await this.projectRepo.save(updateEntity);
      const completeEntity = await this.getEntityByIdOrFail(savedEntity.id);

      return ProjectMapper.toResponse(completeEntity);
    } catch (error) {
      throw new NotFoundException(`The manager id ${dto.managerId} was not found or update failed.`);
    }
  }

  async remove(id: number): Promise<void> {
    this.projectRepo.remove(await this.getEntityByIdOrFail(id));
  }

  private async getEntityByIdOrFail(id: number): Promise<Project> {
    return await this.projectRepo.findOne({where: {id}, relations: {manager: true}}).then((entity) => {
      if (!entity) throw new NotFoundException(`Project id ${id} not found.`);
      return entity;
    });
  }
}
