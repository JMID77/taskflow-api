import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { AuthToken, AuthTokenType } from "./entity/auth.token";
import { IsNull, MoreThan, Repository } from "typeorm";
import { createHash, randomBytes } from "crypto";

const TOKEN_TTL_MS: Record<AuthTokenType, number> = {
    [AuthTokenType.EMAIL_VERIFICATION]: 24 * 60 * 60 * 1000, // 24 h
    [AuthTokenType.PASSWORD_RESET]: 60 * 60 * 1000, // à ajuster plus tard
};

@Injectable()
export class AuthTokenService {
    constructor(@InjectRepository(AuthToken) private readonly repo: Repository<AuthToken>) { }

    private hash(token: string): string {
        return createHash('sha256').update(token).digest('hex');
    }

    /** Retourne le jeton EN CLAIR (à mettre dans le lien du mail). */
    async create(userId: number, type: AuthTokenType): Promise<string> {
        await this.invalidateAll(userId, type);
        const token = randomBytes(32).toString('hex');
        await this.repo.save(
            this.repo.create({
                userId,
                type,
                tokenHash: this.hash(token),
                expiresAt: new Date(Date.now() + TOKEN_TTL_MS[type]),
                usedAt: null,
            }),
        );
        return token;
    }

    /** Retourne l'id utilisateur si le jeton est valide, sinon null. */
    async consume(token: string, type: AuthTokenType): Promise<number | null> {
        const tokenHash = this.hash(token);
        const result = await this.repo.update(
            { tokenHash, type, usedAt: IsNull(), expiresAt: MoreThan(new Date()) },
            { usedAt: new Date() },
        );
        if (result.affected !== 1) return null;
        const row = await this.repo.findOneByOrFail({ tokenHash });
        return row.userId;
    }

    /** Supprime les jetons non utilisés (utile pour un renvoi de mail). */
    async invalidateAll(userId: number, type: AuthTokenType): Promise<void> {
        await this.repo.delete({ userId, type, usedAt: IsNull() });
    }
}