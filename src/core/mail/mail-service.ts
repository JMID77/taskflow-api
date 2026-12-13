import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Transporter, createTransport } from "nodemailer";


@Injectable()
export class MailService {
    private readonly transporter: Transporter;

    constructor(private readonly config: ConfigService) {
        this.transporter = createTransport({
            host: this.config.get<string>('MAIL_HOST'),
            port: Number(this.config.get('MAIL_PORT')),
            secure: false, // Mailpit en développement : pas de TLS
        });
    }

    async sendVerificationEmail(to: string, token: string): Promise<void> {
        const url = `${this.config.get<string>('APP_URL')}/api/v1/auth/verify-email?token=${token}`;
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
        // Pas encore de front : ce lien est un emplacement. En dev, copie le jeton dans Mailpit et appelle POST /auth/reset-password.
        const url = `${this.config.get<string>('APP_URL')}/reset-password?token=${token}`;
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
}