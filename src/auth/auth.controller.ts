import { Body, Controller, Get, HttpCode, Post, Query, UnauthorizedException } from '@nestjs/common';
import { Public, SignInService } from '@nestjs/authentication';
import { SignInDto, SignUpDto } from './dto/auth.dto';
import { CredentialsService } from './credentials.service';
import { ResendVerificationDto } from './dto/resend-verifcation.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

@Public() // les deux routes sont ouvertes à tous
@Controller('auth')
export class AuthController {
  constructor(
    private readonly credentialsService: CredentialsService,
    private readonly signInService: SignInService,
  ) { }

  @Post('sign-up')
  async signUp(@Body() body: SignUpDto): Promise<{ id: string; email: string; emailVerified: boolean; }> {
    return await this.credentialsService.register(body);
  }

  @Post('sign-in')
  @HttpCode(200)
  async signIn(@Body() body: SignInDto): Promise<{ id: string; email: string; emailVerified: boolean; } | null> {
    const user = await this.credentialsService.verify(body.email, body.password);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }
    await this.signInService.signIn(user.id, { method: 'password' });
    return user;
  }

  @Get('verify-email')
  async verifyEmail(@Query('token') token: string) {
    await this.credentialsService.confirmEmail(token);
    return { message: 'Adresse email confirmée' };
  }

  @Post('resend-verification')
  @HttpCode(200)
  async resendVerification(@Body() body: ResendVerificationDto) {
    await this.credentialsService.resendVerification(body.email);
    return { message: 'Si un compte non vérifié existe pour cette adresse, un email vient d’être envoyé.' };
  }

  @Post('forgot-password')
  @HttpCode(200)
  async forgotPassword(@Body() body: ForgotPasswordDto) {
    await this.credentialsService.requestPasswordReset(body.email);
    return { message: 'Si un compte existe pour cette adresse, un email vient d’être envoyé.' };
  }

  @Post('reset-password')
  @HttpCode(200)
  async resetPassword(@Body() body: ResetPasswordDto) {
    await this.credentialsService.resetPassword(body.token, body.password);
    return { message: 'Mot de passe modifié' };
  }
}