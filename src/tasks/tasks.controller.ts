import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, ParseIntPipe } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { ResponseTaskDto } from './dto/response-task.dto';
import { User } from '../users/entities/user.entity';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { TaskPolicy } from './policy/task-policy';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiInternalServerErrorResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ApiErrorResponseDto } from '../core/http/openapi-response.dto';


@ApiTags('Tasks')
@ApiCookieAuth('session-cookie')
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) { }

  @ApiOperation({ summary: 'List tasks visible to the current user.' })
  @ApiOkResponse({ type: ResponseTaskDto, isArray: true })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Can.Anyone()
  @Get()
  findAll(@CurrentUser() user: User): Promise<ResponseTaskDto[]> {
    return this.tasksService.findAll(user);
  }

  @ApiOperation({ summary: 'Get a task by ID.' })
  @ApiParam({ name: 'id', type: Number, description: 'Task identifier.' })
  @ApiOkResponse({ type: ResponseTaskDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto, description: 'The ID must be an integer.' })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Can.Anyone()
  @Get(':id')
  findById(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number): Promise<ResponseTaskDto> {
    return this.tasksService.findById(user, id);
  }

  @ApiOperation({ summary: 'Create a task.' })
  @ApiCreatedResponse({ type: ResponseTaskDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  @ApiConflictResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Can(TaskPolicy, 'create') // seuls MANAGER (et ADMIN via before) passent
  @Post()
  create(@CurrentUser() user: User, @Body() dto: CreateTaskDto): Promise<ResponseTaskDto> {
    return this.tasksService.create(user, dto);
  }

  @ApiOperation({ summary: 'Update a task.' })
  @ApiParam({ name: 'id', type: Number, description: 'Task identifier.' })
  @ApiOkResponse({ type: ResponseTaskDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto, description: 'The ID must be an integer or the body is invalid.' })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  @ApiConflictResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Can.Anyone()
  @Patch(':id')
  update(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number, @Body() dto: UpdateTaskDto): Promise<ResponseTaskDto> {
    return this.tasksService.update(user, id, dto);
  }

  @ApiOperation({ summary: 'Delete a task.' })
  @ApiParam({ name: 'id', type: Number, description: 'Task identifier.' })
  @ApiNoContentResponse({ description: 'Task deleted.' })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto, description: 'The ID must be an integer.' })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Can.Anyone()
  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.tasksService.remove(user, id);
  }
}