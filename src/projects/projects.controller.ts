import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe, Headers } from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { ResponseProjectDto } from './dto/response-project';
import { CreateProjectMemberDto } from './dto/create-project-member.dto';
import { Can } from '@nestjs/authorization';
import { CurrentUser } from '@nestjs/authentication';
import { User } from '../users/entities/user.entity';
import {
  ApiHeader,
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
@ApiHeader({
  name: 'x-organization-id',
  required: false,
  description: 'Required when the account belongs to more than one organization.',
})
@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) { }

  @ApiOperation({ summary: 'List projects visible to the current user.' })
  @ApiOkResponse({ type: ResponseProjectDto, isArray: true })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Can.Anyone()
  @Get()
  findAll(
    @CurrentUser() user: User,
    @Headers('x-organization-id') organizationId?: string,
  ): Promise<ResponseProjectDto[]> {
    return this.projectsService.findAll(user, organizationId);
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
  findOne(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Headers('x-organization-id') organizationId?: string,
  ): Promise<ResponseProjectDto> {
    return this.projectsService.findById(user, id, organizationId);
  }

  @ApiOperation({ summary: 'Create a project.' })
  @ApiCreatedResponse({ type: ResponseProjectDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  @ApiConflictResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Can.Anyone()
  @Post()
  create(
    @CurrentUser() user: User,
    @Body() dto: CreateProjectDto,
    @Headers('x-organization-id') organizationId?: string,
  ): Promise<ResponseProjectDto> {
    return this.projectsService.create(user, dto, organizationId);
  }

  @ApiOperation({ summary: 'Add an organization MEMBER to a project.' })
  @ApiCreatedResponse({ description: 'Project membership created.' })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  @ApiConflictResponse({ type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Can.Anyone()
  @Post(':id/members')
  addMember(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateProjectMemberDto,
    @Headers('x-organization-id') organizationId?: string,
  ): Promise<{ projectId: string; userId: string }> {
    return this.projectsService.addMember(user, id, dto, organizationId);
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
  update(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProjectDto,
    @Headers('x-organization-id') organizationId?: string,
  ): Promise<ResponseProjectDto> {
    return this.projectsService.update(user, id, dto, organizationId);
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
  remove(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Headers('x-organization-id') organizationId?: string,
  ): Promise<void> {
    return this.projectsService.remove(user, id, organizationId);
  }
}
