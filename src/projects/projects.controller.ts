import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe } from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { ResponseProjectDto } from './dto/response-project';
import { Can } from '@nestjs/authorization';
import { CurrentUser } from '@nestjs/authentication';
import { User } from '../users/entities/user.entity';
import { ProjectPolicy } from './policy/project-policy';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiInternalServerErrorResponse,
  ApiNotFoundResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ApiErrorResponseDto } from '../core/http/openapi-response.dto';


@ApiTags('Projects')
@ApiCookieAuth('session-cookie')
@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) { }

  @ApiOperation({ summary: 'List projects visible to the current user.' })
  @ApiOkResponse({ type: ResponseProjectDto, isArray: true })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Can.Anyone()
  @Get()
  findAll(@CurrentUser() user: User): Promise<ResponseProjectDto[]> {
    return this.projectsService.findAll(user);
  }

  @ApiOperation({ summary: 'Get a project by ID.' })
  @ApiParam({ name: 'id', type: Number, description: 'Project identifier.' })
  @ApiOkResponse({ type: ResponseProjectDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto, description: 'The ID must be an integer.' })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Can.Anyone()
  @Get(':id')
  findOne(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number): Promise<ResponseProjectDto> {
    return this.projectsService.findById(user, id);
  }

  @ApiOperation({ summary: 'Create a project.' })
  @ApiCreatedResponse({ type: ResponseProjectDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  @ApiConflictResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Can(ProjectPolicy, 'create') // seuls MANAGER (et ADMIN via before) passent
  @Post()
  create(@CurrentUser() user: User, @Body() dto: CreateProjectDto): Promise<ResponseProjectDto> {
    return this.projectsService.create(user, dto);
  }

  @ApiOperation({ summary: 'Update a project.' })
  @ApiParam({ name: 'id', type: Number, description: 'Project identifier.' })
  @ApiOkResponse({ type: ResponseProjectDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto, description: 'The ID must be an integer or the body is invalid.' })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  @ApiConflictResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Can.Anyone()
  @Patch(':id')
  update(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number, @Body() dto: UpdateProjectDto): Promise<ResponseProjectDto> {
    return this.projectsService.update(user, id, dto);
  }

  @ApiOperation({ summary: 'Delete a project.' })
  @ApiParam({ name: 'id', type: Number, description: 'Project identifier.' })
  @ApiNoContentResponse({ description: 'Project deleted.' })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto, description: 'The ID must be an integer.' })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Can.Anyone()
  @Delete(':id')
  remove(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.projectsService.remove(user, id);
  }
}
