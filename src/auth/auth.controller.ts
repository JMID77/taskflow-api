import { Body, Controller, Get, HttpCode, Post, Query, UnauthorizedException } from '@nestjs/common';
import { Public, SignInService } from '@nestjs/authentication';
import { SignInDto, SignUpDto } from './dto/auth.dto';
import { CredentialsService } from './credentials.service';
import { ResendVerificationDto } from './dto/resend-verifcation.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiInternalServerErrorResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ApiErrorResponseDto, AuthUserResponseDto, MessageResponseDto } from '../core/http/openapi-response.dto';

@Public() // les deux routes sont ouvertes à tous
@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly credentialsService: CredentialsService,
    private readonly signInService: SignInService,
  ) { }

  @ApiOperation({ summary: 'Register a user and send an email verification link.' })
  @ApiCreatedResponse({ type: AuthUserResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiConflictResponse({ type: ApiErrorResponseDto, description: 'The email is already registered.' })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Post('sign-up')
  async signUp(@Body() body: SignUpDto): Promise<AuthUserResponseDto> {
    return await this.credentialsService.register(body);
  }

  @ApiOperation({ summary: 'Sign in and set the session cookie.' })
  @ApiResponse({
    status: 200,
    type: AuthUserResponseDto,
    headers: {
      'Set-Cookie': {
        description: 'HttpOnly session cookie. Its name depends on the environment.',
        schema: { type: 'string' },
      },
    },
  })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto, description: 'Invalid credentials.' })
  @ApiForbiddenResponse({ type: ApiErrorResponseDto, description: 'The email address is not verified.' })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Post('sign-in')
  @HttpCode(200)
  async signIn(@Body() body: SignInDto): Promise<AuthUserResponseDto | null> {
    const user = await this.credentialsService.verify(body.email, body.password);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }
    await this.signInService.signIn(user.id, { method: 'password' });
    return user;
  }

  @ApiOperation({ summary: 'Verify an email address using its one-time token.' })
  @ApiQuery({ name: 'token', required: true, type: String, description: 'Single-use verification token.' })
  @ApiOkResponse({ type: MessageResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto, description: 'The token is invalid or expired.' })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Get('verify-email')
  async verifyEmail(@Query('token') token: string) {
    await this.credentialsService.confirmEmail(token);
    return { message: 'Adresse email confirmée' };
  }

  @ApiOperation({ summary: 'Request another email verification message.' })
  @ApiOkResponse({ type: MessageResponseDto, description: 'The same message is returned regardless of account existence.' })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Post('resend-verification')
  @HttpCode(200)
  async resendVerification(@Body() body: ResendVerificationDto) {
    await this.credentialsService.resendVerification(body.email);
    return { message: 'Si un compte non vérifié existe pour cette adresse, un email vient d’être envoyé.' };
  }

  @ApiOperation({ summary: 'Request a password reset email.' })
  @ApiOkResponse({ type: MessageResponseDto, description: 'The same message is returned regardless of account existence.' })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Post('forgot-password')
  @HttpCode(200)
  async forgotPassword(@Body() body: ForgotPasswordDto) {
    await this.credentialsService.requestPasswordReset(body.email);
    return { message: 'Si un compte existe pour cette adresse, un email vient d’être envoyé.' };
  }

  @ApiOperation({ summary: 'Reset a password using its one-time token.' })
  @ApiOkResponse({ type: MessageResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto, description: 'The token is invalid or expired.' })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  @Post('reset-password')
  @HttpCode(200)
  async resetPassword(@Body() body: ResetPasswordDto) {
    await this.credentialsService.resetPassword(body.token, body.password);
    return { message: 'Mot de passe modifié' };
  }
}