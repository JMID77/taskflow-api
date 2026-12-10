import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { Task } from './entities/task.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TaskMapper } from './dto/task.mapper';
import { ResponseTaskDto } from './dto/response-task.dto';
import { User } from '../users/entities/user.entity';

@Injectable()
export class TasksService {
  constructor(@InjectRepository(Task) private readonly taskRepo: Repository<Task>, @InjectRepository(User) private readonly userRepo: Repository<User>) {

  }

  async findAll(): Promise<ResponseTaskDto[]> {
    return TaskMapper.toResponses(await this.taskRepo.find({order: {title: "ASC"}, relations: {owner: true}}));
  }

  async findById(id: number): Promise<ResponseTaskDto> {
    const task = await this.getEntityByIdOrFail(id);

    if (!task) throw new NotFoundException(`Task id ${id} not found.`);

    return TaskMapper.toResponse(task);
  }

  async create(dto: CreateTaskDto): Promise<ResponseTaskDto> {
    console.log("SERVICE > TASKS - create");
    console.log(dto);
    
    if (!dto.ownerId) {
      throw new BadRequestException(`The ower id is mandatory.`);
    }
    
    try {
      const task: Task = this.taskRepo.create({
        ...TaskMapper.toEntity(dto),
        owner: {id: dto.ownerId}
     });  // Memory entity
      
     const savedEntity = await this.taskRepo.save(task)
     const completeEntity = await this.getEntityByIdOrFail(savedEntity.id);

      console.log(completeEntity);
      return TaskMapper.toResponse(completeEntity); // Persist into db
    } catch (error) {
      throw new NotFoundException(`The owner id ${dto.ownerId} was not found or assignment failed.`)
    }
  }

  async update(id: number, dto: UpdateTaskDto): Promise<ResponseTaskDto> {
    console.log("SERVICE > TASKS - update");
    console.log(dto);

    if (!dto.ownerId) {
      throw new BadRequestException(`The ower id is mandatory.`);
    }

    const task = await this.getEntityByIdOrFail(id);

    try {
      const updateEntity = this.taskRepo.merge(task, {
        ...dto,
        owner: {id: dto.ownerId}
      });
      
      const savedEntity = await this.taskRepo.save(updateEntity);
      const completeEntity = await this.getEntityByIdOrFail(savedEntity.id);

      return TaskMapper.toResponse(completeEntity);
    } catch (error) {
      throw new NotFoundException(`The owner id ${dto.ownerId} was not found or update failed.`);
    }
  }

  async remove(id: number): Promise<void> {
    await this.taskRepo.remove(await this.getEntityByIdOrFail(id));
  }

  private async getEntityByIdOrFail(id: number): Promise<Task> {
    const entity = await this.taskRepo.findOne({ where: { id }, relations: {owner: true} }).then((entity) => {
      if (!entity) throw new NotFoundException(`Task id ${id} not found.`);
      return entity;
    });
    return entity;
  }
}
