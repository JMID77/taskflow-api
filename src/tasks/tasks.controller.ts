import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, ParseIntPipe } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { ResponseTaskDto } from './dto/response-task.dto';

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  
  @Get()
  findAll(): Promise<ResponseTaskDto[]> {
    return this.tasksService.findAll();
  }

  @Get(':id')
  findById(@Param('id', ParseIntPipe) id: number): Promise<ResponseTaskDto> {
    return this.tasksService.findById(id);
  }

  @Post()
  create(@Body() dto: CreateTaskDto): Promise<ResponseTaskDto> {
    console.log("CONTROLLER > TASKS - POST");
    console.log(dto);
    return this.tasksService.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateTaskDto): Promise<ResponseTaskDto> {
    console.log("CONTROLLER > TASKS - PATCH");
    console.log(dto);
    return this.tasksService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.tasksService.remove(id);
  }
}
