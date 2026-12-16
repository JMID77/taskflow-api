import { CurrentUser } from "@nestjs/authentication";
import { Controller, Get } from "@nestjs/common";
import { User } from "../users/entities/user.entity";
import { Can } from "@nestjs/authorization";
import { ApiCookieAuth, ApiInternalServerErrorResponse, ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { ApiErrorResponseDto, AuthUserResponseDto } from '../core/http/openapi-response.dto';

@Can.Anyone()
@ApiTags('Profile')
@ApiCookieAuth('session-cookie')
@Controller()
export class ProfileController {

    @ApiOperation({ summary: 'Get the current authenticated user.' })
    @ApiOkResponse({ type: AuthUserResponseDto })
    @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
    @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
    @Get('me')
    me(@CurrentUser() user: User) {
        return {
            id: String(user.id),
            email: user.email,
            displayName: user.displayName ?? null,
            emailVerified: user.emailVerified,
            role: user.role,
            systemRole: user.systemRole,
        };
    }
}