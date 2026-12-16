import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizationInvitations1797362000000 implements MigrationInterface {
  name = 'OrganizationInvitations1797362000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE IF NOT EXISTS "organization_invitations" (
        "create_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "update_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "create_by" integer NOT NULL DEFAULT 0,
        "update_by" integer NOT NULL DEFAULT 0,
        "id" BIGSERIAL NOT NULL,
        "email" character varying(255) NOT NULL,
        "organization_id" bigint NOT NULL,
        "project_id" bigint,
        "role" character varying(20),
        "invited_by_id" bigint,
        "token_hash" character varying(64) NOT NULL,
        "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
        "accepted_at" TIMESTAMP WITH TIME ZONE,
        "revoked_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_ORG_INVITATIONS" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_ORG_INVITATIONS_TOKEN_HASH" UNIQUE ("token_hash"),
        CONSTRAINT "CHK_ORG_INVITATION_TARGET"
          CHECK (
            ("project_id" IS NULL AND "role" IN ('MANAGER', 'MEMBER'))
            OR ("project_id" IS NOT NULL AND "role" IS NULL)
          ),
        CONSTRAINT "FK_ORG_INVITATION_ORGANIZATION" FOREIGN KEY ("organization_id")
          REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "FK_ORG_INVITATION_PROJECT" FOREIGN KEY ("project_id")
          REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "FK_ORG_INVITATION_INVITER" FOREIGN KEY ("invited_by_id")
          REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
      )`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_ORG_INVITATIONS_EMAIL"
       ON "organization_invitations" ("organization_id", "email")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_PROJECT_INVITATIONS_EMAIL"
       ON "organization_invitations" ("project_id", "email")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "organization_invitations"`);
  }
}
