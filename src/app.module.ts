import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TasksModule } from './tasks/tasks.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Task } from './tasks/entities/task.entity';
import { DatabaseCommonModule } from './core/database/database-module';
import { validate } from './core/env.validation';
import { UsersModule } from './users/users.module';
import { User } from './users/entities/user.entity';
import { ProjectsModule } from './projects/projects.module';
import { Project } from './projects/entities/project.entity';
import { AuthModule } from './auth/auth.module';
import { AuthenticationModule } from '@nestjs/authentication';
import { AuthToken } from './auth/entity/auth.token';
import { AuthorizationModule } from '@nestjs/authorization';
import type { Duration } from '@nestjs/authentication';
import { SessionEntity } from './auth/entity/session-entity';
import { Organization } from './organizations/entities/organization.entity';
import { OrganizationMembership } from './organizations/entities/organization-membership.entity';
import { OrganizationInvitation } from './organizations/entities/organization-invitation.entity';
import { ProjectMember } from './projects/entities/project-member.entity';
import { OrganizationsModule } from './organizations/organizations.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      // Gestion variable d'environnement
      isGlobal: true,
      validate,   // Validate the environment variable
    }),
    TypeOrmModule.forRootAsync({
      // Connexion DB
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('DB_HOST'),
        database: config.get<string>('DB_DATABASE'),
        port: parseInt(config.get<string>('DB_PORT') || '5432', 10),
        username: config.get<string>('DB_USERNAME'),
        password: config.get<string>('DB_PASSWORD'),
        entities: [
          Task,
          User,
          Project,
          AuthToken,
          SessionEntity,
          Organization,
          OrganizationMembership,
          OrganizationInvitation,
          ProjectMember,
        ],
        synchronize: config.get<string>('DB_SYNCHRONIZE') === 'true',
        logging: config.get<string>('DB_LOGGING') === 'true',
        bigNumberStrings: false,  // Eviter que les Bigint ne revienne en STRING depuis PG vers Nest
      }),
    }),
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        session: {
          absoluteTtl: config.get<Duration>('SESSION_ABSOLUTE_TTL', '14d'),   // Max duration for session
          idleTtl: config.get<Duration>('SESSION_IDLE_TTL', '7d'),
          touchInterval: config.get<Duration>('SESSION_TOUCH_INTERVAL', '1m'),
          cookie: {
            secure: config.get<string>('NODE_ENV') !== 'test',
          },
        },
      }),
    }),
    AuthorizationModule.forRoot(),
    DatabaseCommonModule,
    OrganizationsModule,
    TasksModule,
    UsersModule,
    ProjectsModule,
    AuthModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }
