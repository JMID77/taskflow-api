import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TasksModule } from './tasks/tasks.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Task } from './tasks/entities/task.entity';
import { DatabaseCommonModule } from './core/database/database-module';

@Module({
  imports: [
    ConfigModule.forRoot({
      // Gestion variable d'environnement
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      // Connexion DB
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('POSTGRES_HOST'),
        database: configService.get<string>('POSTGRES_DB'),
        port: parseInt(configService.get<string>('POSTGRES_PORT') || '5432', 10),
        username: configService.get<string>('POSTGRES_USER'),
        password: configService.get<string>('POSTGRES_PASSWORD'),
        entities: [Task],
        synchronize: true,
      }),
    }),
    DatabaseCommonModule,
    TasksModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
