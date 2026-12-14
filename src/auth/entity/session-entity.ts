import type { MfaState } from '@nestjs/authentication';
import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

export type Json = object | string | number | boolean | null;

// Pas de BaseEntityTrack : ces lignes sont gérées par le paquet, pas par ton audit.
@Entity('sessions')
@Index('sessions_user_id_idx', ['userId'])
@Index('sessions_expires_at_idx', ['expiresAt'])
export class SessionEntity {
  @PrimaryColumn({ type: 'text' })
  id: string; // empreinte SHA-256 du jeton du cookie, jamais le jeton lui-même

  @Column({ type: 'text', name: 'user_id' })
  userId: string; // texte : le paquet manipule les identifiants en chaîne

  @Column({ type: 'timestamptz', name: 'created_at' })
  createdAt: Date;

  @Column({ type: 'timestamptz', name: 'expires_at' })
  expiresAt: Date;

  @Column({ type: 'timestamptz', name: 'last_active_at' })
  lastActiveAt: Date;

  @Column({ type: 'text', nullable: true })
  mfa: MfaState | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, Json> | null;
}