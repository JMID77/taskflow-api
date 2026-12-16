import {
  Controller,
  HttpCode,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { SignInService } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  ApiCookieAuth,
  ApiInternalServerErrorResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  ApiErrorResponseDto,
  MessageResponseDto,
} from '../core/http/openapi-response.dto';

@ApiTags('Authentication')
@ApiCookieAuth('session-cookie')
@Can.Anyone()
@Controller('auth')
export class SessionController {
  constructor(private readonly signInService: SignInService) {}

  @ApiOperation({ summary: "End the current browser's session." })
  @ApiOkResponse({ type: MessageResponseDto })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Post('sign-out')
  @HttpCode(200)
  async signOut(): Promise<MessageResponseDto> {
    const signedOut = await this.signInService.signOut();
    if (!signedOut) {
      throw new UnauthorizedException('No active session.');
    }

    return { message: 'Signed out.' };
  }
}
