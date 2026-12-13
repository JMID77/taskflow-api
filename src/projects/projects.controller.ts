import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe } from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { ResponseProjectDto } from './dto/response-project';
import { Can } from '@nestjs/authorization';
import { CurrentUser } from '@nestjs/authentication';
import { User } from '../users/entities/user.entity';
import { ProjectPolicy } from './policy/project-policy';


@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) { }

  @Can.Anyone()
  @Get()
  findAll(@CurrentUser() user: User): Promise<ResponseProjectDto[]> {
    return this.projectsService.findAll(user);
  }

  @Can.Anyone()
  @Get(':id')
  findOne(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number): Promise<ResponseProjectDto> {
    return this.projectsService.findById(user, id);
  }

  @Can(ProjectPolicy, 'create') // seuls MANAGER (et ADMIN via before) passent
  @Post()
  create(@CurrentUser() user: User, @Body() dto: CreateProjectDto): Promise<ResponseProjectDto> {
    return this.projectsService.create(user, dto);
  }

  @Can.Anyone()
  @Patch(':id')
  update(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number, @Body() dto: UpdateProjectDto): Promise<ResponseProjectDto> {
    return this.projectsService.update(user, id, dto);
  }

  @Can.Anyone()
  @Delete(':id')
  remove(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.projectsService.remove(user, id);
  }
}
