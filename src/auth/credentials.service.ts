import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PasswordHasher, SessionService } from '@nestjs/authentication';
import { User } from '../users/entities/user.entity'; // adapte le chemin
import { SignUpDto } from './dto/auth.dto';
import { AuthTokenType } from './entity/auth.token';
import { AuthTokenService } from './auth.token-service';
import { MailService } from '../core/mail/mail-service';

// Même normalisation que la doc : sans elle, "Bob@x.com" et "bob@x.com" seraient deux comptes
const normalizeEmail = (email: string) => email.trim().normalize('NFC').toLowerCase();

@Injectable()
export class CredentialsService {
  private readonly logger = new Logger(CredentialsService.name);

  constructor(
    @InjectRepository(User) private readonly usersRepository: Repository<User>,
    private readonly passwordHasher: PasswordHasher,
    private readonly authTokenService: AuthTokenService,
    private readonly mailService: MailService,
    private readonly sessionService: SessionService,
  ) { }

  async register(dto: SignUpDto) {
    const email = normalizeEmail(dto.email);
    if (await this.usersRepository.findOne({ where: { email } })) {
      throw new ConflictException('Email already registered');
    }
    const user = this.usersRepository.create({
      email,
      passwordHash: await this.passwordHasher.hash(dto.password),
      displayName: dto.displayName?.trim() || null,
    });
    const savedEntity = await this.usersRepository.save(user);
    await this.sendVerification(savedEntity);
    return this.toSafe(savedEntity);
  }

  /** L'utilisateur, ou null si l'email ou le mot de passe est faux. */
  async verify(rawEmail: string, password: string) {
    const user = await this.usersRepository.findOne({
      where: { email: normalizeEmail(rawEmail) },
      select: {
        id: true,
        email: true,
        displayName: true,
        emailVerified: true,
        role: true,
        systemRole: true,
        passwordHash: true,
      },
    });

    // Sans compte, verify() compare à un faux hash : le temps de réponse ne révèle pas quels emails existent
    const valid = await this.passwordHasher.verify(password, user?.passwordHash);
    if (!valid || !user?.passwordHash) {
      return null;
    }
    // Si les paramètres de hachage ont changé depuis, on met le hash à jour maintenant (on a le mot de passe en clair)
    if (this.passwordHasher.needsRehash(user.passwordHash)) {
      await this.usersRepository.update(user.id, {
        passwordHash: await this.passwordHasher.hash(password),
      });
    }
    if (!user.emailVerified) {
      throw new ForbiddenException('Email not verified');
    }
    return this.toSafe(user);
  }

  // Jamais l'entity ni le hash vers le controller. Adapte à ta convention de mapper/DTO de réponse.
  // String(...) : l'id est un bigint, et la doc manipule les ids sous forme de chaîne.
  private toSafe(user: User) {
    return {
      id: String(user.id),
      email: user.email,
      displayName: user.displayName ?? null,
      emailVerified: user.emailVerified,
      role: user.role,
      systemRole: user.systemRole,
    };
  }

  async confirmEmail(token: string): Promise<void> {
    if (!token) {
      throw new BadRequestException('Lien invalide ou expiré');
    }
    const userId = await this.authTokenService.consume(token, AuthTokenType.EMAIL_VERIFICATION);
    if (userId === null) {
      throw new BadRequestException('Lien invalide ou expiré');
    }
    await this.usersRepository.update(userId, {
      emailVerified: true,
      emailVerifiedAt: new Date(),
    });
  }

  async resendVerification(rawEmail: string): Promise<void> {
    const user = await this.usersRepository.findOne({
      where: { email: normalizeEmail(rawEmail) },
    });
    if (user && !user.emailVerified) {
      await this.sendVerification(user);
    }
    // Aucune erreur dans les autres cas : voir le controller
  }

  private async sendVerification(user: User): Promise<void> {
    try {
      const token = await this.authTokenService.create(user.id, AuthTokenType.EMAIL_VERIFICATION);
      await this.mailService.sendVerificationEmail(user.email, token);
    } catch (error) {
      this.logger.error(
        `Échec de l'envoi du mail de vérification pour l'utilisateur ${user.id}`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  async requestPasswordReset(rawEmail: string): Promise<void> {
    const user = await this.usersRepository.findOne({
      where: { email: normalizeEmail(rawEmail) },
    });
    if (!user) return; // aucune erreur : voir le controller

    try {
      const token = await this.authTokenService.create(user.id, AuthTokenType.PASSWORD_RESET);
      await this.mailService.sendPasswordResetEmail(user.email, token);
    } catch (error) {
      const errorCode =
        typeof error === 'object' && error !== null && 'code' in error
          ? String(error.code)
          : 'UNKNOWN';
      this.logger.error(
        `Échec de la demande de réinitialisation pour l'utilisateur ${user.id} (code : ${errorCode})`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    if (!token) {
      throw new BadRequestException('Lien invalide ou expiré');
    }
    const userId = await this.authTokenService.consume(token, AuthTokenType.PASSWORD_RESET);
    if (userId === null) {
      throw new BadRequestException('Lien invalide ou expiré');
    }

    await this.usersRepository.update(userId, {
      passwordHash: await this.passwordHasher.hash(newPassword),
    });

    // Une session volée ne survit pas au changement de mot de passe
    await this.sessionService.revokeAll(String(userId));
  }
}