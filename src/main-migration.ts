// src/main-migration.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { UsersService } from './users/users.service';

async function runMigration() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const usersService = app.get(UsersService);

  await usersService.migratePlaintextPasswords();
  
  await app.close();
  process.exit(0);
}

runMigration();

/*
>>> npx ts-node src/main-migration.ts
*/
