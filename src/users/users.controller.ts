import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe, HttpCode } from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ResponseUserDto } from './dto/response-user.dto';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { User } from './entities/user.entity';
import { UserPolicy } from './policy/user-policy';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Can(UserPolicy, 'viewAll')
  @Get()
  findAll(@CurrentUser() user: User) {
    return this.usersService.findAll(user);
  }

  @Can(UserPolicy, 'viewAll')   // garde de route ; le service renvoie 404 si le MANAGER vise un non-MEMBER
  @Get(':id')
  findOne(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number) {
    return this.usersService.findById(user, id);
  }

  @Can(UserPolicy, 'create')
  @Post()
  create(@Body() dto: CreateUserDto): Promise<ResponseUserDto> {
    return this.usersService.create(dto);
  }

  @Can(UserPolicy, 'update')
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateUserDto): Promise<ResponseUserDto> {
    return this.usersService.update(id, dto);
  }

  @Can(UserPolicy, 'delete')
  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.usersService.remove(id);
  }
}
