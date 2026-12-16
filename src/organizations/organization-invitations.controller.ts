import {
  Body,
  Controller,
  Headers,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  ApiBadRequestResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiHeader,
  ApiInternalServerErrorResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ApiErrorResponseDto } from '../core/http/openapi-response.dto';
import { User } from '../users/entities/user.entity';
import { AcceptOrganizationInvitationDto } from './dto/accept-organization-invitation.dto';
import { CreateOrganizationInvitationDto } from './dto/create-organization-invitation.dto';
import { CreateProjectInvitationDto } from './dto/create-project-invitation.dto';
import { OrganizationInvitationsService } from './organization-invitations.service';

@ApiTags('Invitations')
@Controller()
export class OrganizationInvitationsController {
  constructor(private readonly invitationsService: OrganizationInvitationsService) {}

  @ApiOperation({
    summary: 'Invite a MANAGER or MEMBER to the selected organization. Managers can invite MEMBER only.',
  })
  @ApiCookieAuth('session-cookie')
  @ApiHeader({ name: 'x-organization-id', required: false })
  @ApiCreatedResponse({ description: 'Invitation email sent.' })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Can.Anyone()
  @Post('organizations/invitations')
  inviteOrganizationMember(
    @CurrentUser() user: User,
    @Body() dto: CreateOrganizationInvitationDto,
    @Headers('x-organization-id') organizationId?: string,
  ) {
    return this.invitationsService.inviteOrganizationMember(user, dto, organizationId);
  }

  @ApiOperation({ summary: 'Invite an organization MEMBER to a project.' })
  @ApiCookieAuth('session-cookie')
  @ApiHeader({ name: 'x-organization-id', required: false })
  @ApiCreatedResponse({ description: 'Invitation email sent.' })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Can.Anyone()
  @Post('projects/:projectId/invitations')
  inviteProjectMember(
    @CurrentUser() user: User,
    @Param('projectId', ParseIntPipe) projectId: number,
    @Body() dto: CreateProjectInvitationDto,
    @Headers('x-organization-id') organizationId?: string,
  ) {
    return this.invitationsService.inviteProjectMember(user, projectId, dto, organizationId);
  }

  @ApiOperation({ summary: 'Accept an organization or project invitation using its email token.' })
  @ApiOkResponse({ description: 'Invitation accepted.' })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiForbiddenResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Public()
  @Post('organizations/invitations/accept')
  @HttpCode(200)
  accept(@Body() dto: AcceptOrganizationInvitationDto) {
    return this.invitationsService.accept(dto);
  }
}
