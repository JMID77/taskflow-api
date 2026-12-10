import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { Task } from './entities/task.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TaskMapper } from './dto/task.mapper';
import { ResponseTaskDto } from './dto/response-task.dto';

@Injectable()
export class TasksService {
  constructor(@InjectRepository(Task) private readonly taskRepo: Repository<Task>) {

  }

  async findAll(): Promise<ResponseTaskDto[]> {
    return TaskMapper.fromEntities(await this.taskRepo.find({order: {title: "ASC"}}));
  }

  async findById(id: number): Promise<ResponseTaskDto> {
    const task = await this.getEntityByIdOrFail(id);

    if (!task) throw new NotFoundException(`Task id ${id} not found.`);

    return TaskMapper.fromEntity(task);
  }

  async create(dto: CreateTaskDto): Promise<ResponseTaskDto> {
    // Any constraints of unicity (actually)
    const task: Task = this.taskRepo.create(TaskMapper.toEntity(dto));  // Memory entity
    return TaskMapper.fromEntity(await this.taskRepo.save(task));     // Persist into db
  }

  async update(id: number, dto: UpdateTaskDto): Promise<ResponseTaskDto> {
    const task = await this.getEntityByIdOrFail(id);

    if (!task) throw new NotFoundException('Task id ${id} not found.');

    const updateEntity = this.taskRepo.merge(task, dto);
    return TaskMapper.fromEntity(await this.taskRepo.save(updateEntity));
  }

  async remove(id: number): Promise<void> {
    await this.taskRepo.remove(await this.getEntityByIdOrFail(id));
  }

  private async getEntityByIdOrFail(id: number): Promise<Task> {
    return await this.taskRepo.findOne({ where: { id } }).then((task) => {
      if (!task) throw new NotFoundException(`Task id ${id} not found.`);
      return task;
    });
  }
}
