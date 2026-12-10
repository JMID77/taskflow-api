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
        entities: [Task, User],
        synchronize: configService.get<boolean>('DB_SYNCHRONIZE'),
      }),
    }),
    DatabaseCommonModule,
    TasksModule,
    UsersModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
