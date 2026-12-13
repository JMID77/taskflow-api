import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { UserPolicy } from './policy/user-policy';

@Module({
  imports: [TypeOrmModule.forFeature([User])],   // enregistre Repository<User>
  controllers: [UsersController],
  providers: [UsersService, UserPolicy],
  exports: [UsersService, TypeOrmModule.forFeature([User])]
})
export class UsersModule {}
