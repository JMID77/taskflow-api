import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, ParseIntPipe } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { ResponseTaskDto } from './dto/response-task.dto';
import { User } from '../users/entities/user.entity';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { TaskPolicy } from './policy/task-policy';


@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) { }

  @Can.Anyone()
  @Get()
  findAll(@CurrentUser() user: User): Promise<ResponseTaskDto[]> {
    return this.tasksService.findAll(user);
  }

  @Can.Anyone()
  @Get(':id')
  findById(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number): Promise<ResponseTaskDto> {
    return this.tasksService.findById(user, id);
  }

  @Can(TaskPolicy, 'create') // seuls MANAGER (et ADMIN via before) passent
  @Post()
  create(@CurrentUser() user: User, @Body() dto: CreateTaskDto): Promise<ResponseTaskDto> {
    return this.tasksService.create(user, dto);
  }

  @Can.Anyone()
  @Patch(':id')
  update(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number, @Body() dto: UpdateTaskDto): Promise<ResponseTaskDto> {
    return this.tasksService.update(user, id, dto);
  }

  @Can.Anyone()
  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.tasksService.remove(user, id);
  }
}