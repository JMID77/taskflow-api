import { Module } from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { ProjectsController } from './projects.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Project } from './entities/project.entity';
import { ProjectPolicy } from './policy/project-policy';
import { User } from '../users/entities/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Project, User])],   // enregistre Repository<User>
  controllers: [ProjectsController],
  providers: [ProjectsService, ProjectPolicy],
  exports: [ProjectsService]
})
export class ProjectsModule {}
