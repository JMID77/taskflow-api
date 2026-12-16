import { Module } from '@nestjs/common';
import { SessionAuth } from './session-auth.provider';
import { UsersModule } from '../users/users.module';
import { CredentialsService } from './credentials.service';
import { AuthController } from './auth.controller';
import { ProfileController } from './profile.controller';
import { AuthToken } from './entity/auth.token';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthTokenService } from './auth.token-service';
import { MailModule } from '../core/mail/mail-module';
import { TypeOrmSessionStore } from './typeorm-session.store';
import { SessionController } from './session.controller';

@Module({
    imports: [UsersModule, TypeOrmModule.forFeature([AuthToken]), MailModule],
    controllers: [AuthController, ProfileController, SessionController],
    providers: [SessionAuth, CredentialsService, AuthTokenService, TypeOrmSessionStore],
    exports: [AuthTokenService, MailModule]
})
export class AuthModule {}
