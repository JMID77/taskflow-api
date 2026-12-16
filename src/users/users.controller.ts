import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe, HttpCode, Headers } from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ResponseUserDto } from './dto/response-user.dto';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { User } from './entities/user.entity';
import {
  ApiHeader,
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
@ApiHeader({
  name: 'x-organization-id',
  required: false,
  description: 'Required when the account belongs to more than one organization.',
})
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @ApiOperation({ summary: 'List users visible in the selected organization.' })
  @ApiOkResponse({ type: ResponseUserDto, isArray: true })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Can.Anyone()
  @Get()
  findAll(@CurrentUser() user: User, @Headers('x-organization-id') organizationId?: string) {
    return this.usersService.findAll(user, organizationId);
  }

  @ApiOperation({ summary: 'Get a user by ID.' })
  @ApiParam({ name: 'id', type: Number, description: 'User identifier.' })
  @ApiOkResponse({ type: ResponseUserDto })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ type: ApiErrorResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto, description: 'The ID must be an integer.' })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Can.Anyone()
  @Get(':id')
  findOne(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Headers('x-organization-id') organizationId?: string,
  ) {
    return this.usersService.findById(user, id, organizationId);
  }

  @ApiOperation({ summary: 'Create a user in the selected organization. Owner only.' })
  @ApiCreatedResponse({ type: ResponseUserDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ type: ApiErrorResponseDto })
  @ApiConflictResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Can.Anyone()
  @Post()
  create(
    @CurrentUser() user: User,
    @Body() dto: CreateUserDto,
    @Headers('x-organization-id') organizationId?: string,
  ): Promise<ResponseUserDto> {
    return this.usersService.create(user, dto, organizationId);
  }

  @ApiOperation({ summary: 'Update a user in the selected organization. Owner only.' })
  @ApiParam({ name: 'id', type: Number, description: 'User identifier.' })
  @ApiOkResponse({ type: ResponseUserDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto, description: 'The ID must be an integer or the body is invalid.' })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Can.Anyone()
  @Patch(':id')
  update(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserDto,
    @Headers('x-organization-id') organizationId?: string,
  ): Promise<ResponseUserDto> {
    return this.usersService.update(user, id, dto, organizationId);
  }

  @ApiOperation({ summary: 'Remove a user from the selected organization. Owner only.' })
  @ApiParam({ name: 'id', type: Number, description: 'User identifier.' })
  @ApiNoContentResponse({ description: 'User deleted.' })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ type: ApiErrorResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto, description: 'The ID must be an integer.' })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Can.Anyone()
  @Delete(':id')
  @HttpCode(204)
  remove(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Headers('x-organization-id') organizationId?: string,
  ): Promise<void> {
    return this.usersService.remove(user, id, organizationId);
  }
}
