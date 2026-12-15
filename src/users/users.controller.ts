import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe, HttpCode } from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ResponseUserDto } from './dto/response-user.dto';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { User } from './entities/user.entity';
import { UserPolicy } from './policy/user-policy';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiInternalServerErrorResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ApiErrorResponseDto } from '../core/http/openapi-response.dto';

@ApiTags('Users')
@ApiCookieAuth('session-cookie')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @ApiOperation({ summary: 'List visible users.', description: 'Managers see members; admins see all users.' })
  @ApiOkResponse({ type: ResponseUserDto, isArray: true })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Can(UserPolicy, 'viewAll')
  @Get()
  findAll(@CurrentUser() user: User) {
    return this.usersService.findAll(user);
  }

  @ApiOperation({ summary: 'Get a user by ID.' })
  @ApiParam({ name: 'id', type: Number, description: 'User identifier.' })
  @ApiOkResponse({ type: ResponseUserDto })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ type: ApiErrorResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto, description: 'The ID must be an integer.' })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Can(UserPolicy, 'viewAll')   // garde de route ; le service renvoie 404 si le MANAGER vise un non-MEMBER
  @Get(':id')
  findOne(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number) {
    return this.usersService.findById(user, id);
  }

  @ApiOperation({ summary: 'Create a user. Admin only.' })
  @ApiCreatedResponse({ type: ResponseUserDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ type: ApiErrorResponseDto })
  @ApiConflictResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Can(UserPolicy, 'create')
  @Post()
  create(@Body() dto: CreateUserDto): Promise<ResponseUserDto> {
    return this.usersService.create(dto);
  }

  @ApiOperation({ summary: 'Update a user. Admin only.' })
  @ApiParam({ name: 'id', type: Number, description: 'User identifier.' })
  @ApiOkResponse({ type: ResponseUserDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto, description: 'The ID must be an integer or the body is invalid.' })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Can(UserPolicy, 'update')
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateUserDto): Promise<ResponseUserDto> {
    return this.usersService.update(id, dto);
  }

  @ApiOperation({ summary: 'Delete a user. Admin only.' })
  @ApiParam({ name: 'id', type: Number, description: 'User identifier.' })
  @ApiNoContentResponse({ description: 'User deleted.' })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ type: ApiErrorResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto, description: 'The ID must be an integer.' })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Can(UserPolicy, 'delete')
  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.usersService.remove(id);
  }
}
