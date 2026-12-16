import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Transporter, createTransport } from "nodemailer";


@Injectable()
export class MailService {
    private readonly transporter: Transporter;

    constructor(private readonly config: ConfigService) {
        const user = this.config.get<string>('MAIL_USER');
        const password = this.config.get<string>('MAIL_PASSWORD');
        this.transporter = createTransport({
            host: this.config.get<string>('MAIL_HOST'),
            port: Number(this.config.get('MAIL_PORT')),
            secure: this.config.get<string>('MAIL_SECURE') === 'true',
            ...(user && password ? { auth: { user, pass: password } } : {}),
        });
    }

    async sendVerificationEmail(to: string, token: string): Promise<void> {
        const frontendUrl = this.frontendUrl();
        const url = `${frontendUrl}/verify-email?token=${encodeURIComponent(token)}`;
        await this.transporter.sendMail({
            from: this.config.get<string>('MAIL_FROM'),
            to,
            subject: 'Confirmez votre adresse email',
            text: `Bienvenue sur Taskflow.\n\nConfirmez votre adresse en ouvrant ce lien (valable 24 h) :\n${url}`,
            html: `<p>Bienvenue sur Taskflow.</p>
             <p><a href="${url}">Confirmer mon adresse email</a> (valable 24 h)</p>`,
        });
    }

    async sendPasswordResetEmail(to: string, token: string): Promise<void> {
        const frontendUrl = this.frontendUrl();
        const url = `${frontendUrl}/reset-password?token=${encodeURIComponent(token)}`;
        await this.transporter.sendMail({
            from: this.config.get<string>('MAIL_FROM'),
            to,
            subject: 'Réinitialisation de votre mot de passe',
            text: `Vous avez demandé à réinitialiser votre mot de passe.\n\nOuvrez ce lien (valable 1 h) :\n${url}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez ce message.`,
            html: `<p>Vous avez demandé à réinitialiser votre mot de passe.</p>
         <p><a href="${url}">Choisir un nouveau mot de passe</a> (valable 1 h)</p>
         <p>Si vous n'êtes pas à l'origine de cette demande, ignorez ce message.</p>`,
        });
    }

    async sendOrganizationInvitationEmail(
        to: string,
        token: string,
        organizationName: string,
        role: string,
    ): Promise<void> {
        const url = `${this.frontendUrl()}/accept-invitation?token=${encodeURIComponent(token)}`;
        const message = `Vous avez été invité à rejoindre l’organisation « ${organizationName} » avec le rôle ${role}.`;
        await this.sendInvitationEmail(to, url, message);
    }

    async sendProjectInvitationEmail(
        to: string,
        token: string,
        organizationName: string,
        projectName: string,
    ): Promise<void> {
        const url = `${this.frontendUrl()}/accept-invitation?token=${encodeURIComponent(token)}`;
        const message = `Vous avez été invité à rejoindre le projet « ${projectName} » de l’organisation « ${organizationName} ».`;
        await this.sendInvitationEmail(to, url, message);
    }

    private async sendInvitationEmail(to: string, url: string, message: string): Promise<void> {
        const escapedMessage = message
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
        await this.transporter.sendMail({
            from: this.config.get<string>('MAIL_FROM'),
            to,
            subject: 'Invitation à rejoindre Taskflow',
            text: `${message}\n\nAcceptez l’invitation avant 7 jours en ouvrant ce lien :\n${url}`,
            html: `<p>${escapedMessage}</p>
             <p><a href="${url}">Accepter l’invitation</a> (valable 7 jours)</p>`,
        });
    }

    private frontendUrl(): string {
        return this.config.get<string>('FRONTEND_URL', 'http://localhost:4200').replace(/\/$/, '');
    }
}