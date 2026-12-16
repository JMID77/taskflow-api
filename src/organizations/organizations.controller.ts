import { Body, Controller, Get, Post } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { CurrentUser } from '@nestjs/authentication';
import {
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiInternalServerErrorResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ApiErrorResponseDto } from '../core/http/openapi-response.dto';
import { User } from '../users/entities/user.entity';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { ResponseOrganizationDto } from './dto/response-organization.dto';
import { OrganizationsService } from './organizations.service';

@Can.Anyone()
@ApiTags('Organizations')
@ApiCookieAuth('session-cookie')
@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  @ApiOperation({ summary: 'List organizations available to the current account.' })
  @ApiOkResponse({ type: ResponseOrganizationDto, isArray: true })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Get()
  findAll(@CurrentUser() user: User): Promise<ResponseOrganizationDto[]> {
    return this.organizationsService.findAll(user);
  }

  @ApiOperation({ summary: 'Create an organization and become its OWNER.' })
  @ApiCreatedResponse({ type: ResponseOrganizationDto })
  @ApiForbiddenResponse({ type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Post()
  create(
    @CurrentUser() user: User,
    @Body() dto: CreateOrganizationDto,
  ): Promise<ResponseOrganizationDto> {
    return this.organizationsService.create(user, dto);
  }
}
