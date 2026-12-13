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
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('DB_HOST'),
        database: configService.get<string>('DB_DATABASE'),
        port: parseInt(configService.get<string>('DB_PORT') || '5432', 10),
        username: configService.get<string>('DB_USERNAME'),
        password: configService.get<string>('DB_PASSWORD'),
        entities: [Task, User, Project, AuthToken],
        synchronize: configService.get<boolean>('DB_SYNCHRONIZE'),
        logging: configService.get<boolean>('DB_LOGGING'),
        bigNumberStrings: false,  // Eviter que les Bigint ne revienne en STRING depuis PG vers Nest
      }),
    }),
    AuthenticationModule.forRoot({
      session: { 
        absoluteTtl: '14d',   // Max duration for session
        idleTtl: '3d',         // Max duration without activitate on session
        cookie: {
          secure: process.env.NODE_ENV !== 'test',
        }
       },
    }),
    AuthorizationModule.forRoot(),
    DatabaseCommonModule,
    TasksModule,
    UsersModule,
    ProjectsModule,
    AuthModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }
