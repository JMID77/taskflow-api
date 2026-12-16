import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizationFoundation1797350000000 implements MigrationInterface {
  name = 'OrganizationFoundation1797350000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE IF NOT EXISTS "organizations" (
        "create_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "update_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "create_by" integer NOT NULL DEFAULT 0,
        "update_by" integer NOT NULL DEFAULT 0,
        "id" BIGSERIAL NOT NULL,
        "name" character varying(250) NOT NULL,
        CONSTRAINT "PK_ORGANIZATIONS" PRIMARY KEY ("id")
      )`,
    );

    await queryRunner.query(
      `DO $$ BEGIN
        CREATE TYPE "public"."organization_memberships_role_enum" AS ENUM('OWNER', 'MANAGER', 'MEMBER');
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$`,
    );

    await queryRunner.query(
      `CREATE TABLE IF NOT EXISTS "organization_memberships" (
        "create_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "update_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "create_by" integer NOT NULL DEFAULT 0,
        "update_by" integer NOT NULL DEFAULT 0,
        "id" BIGSERIAL NOT NULL,
        "organization_id" bigint NOT NULL,
        "user_id" bigint NOT NULL,
        "role" "public"."organization_memberships_role_enum" NOT NULL,
        CONSTRAINT "UQ_ORG_MEMBERSHIP_ORG_USER" UNIQUE ("organization_id", "user_id"),
        CONSTRAINT "PK_ORGANIZATION_MEMBERSHIPS" PRIMARY KEY ("id"),
        CONSTRAINT "FK_ORG_MEMBERSHIP_ORGANIZATION" FOREIGN KEY ("organization_id")
          REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "FK_ORG_MEMBERSHIP_USER" FOREIGN KEY ("user_id")
          REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_ORG_MEMBERSHIP_USER" ON "organization_memberships" ("user_id")`,
    );

    await queryRunner.query(
      `CREATE TABLE IF NOT EXISTS "project_members" (
        "create_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "update_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "create_by" integer NOT NULL DEFAULT 0,
        "update_by" integer NOT NULL DEFAULT 0,
        "id" BIGSERIAL NOT NULL,
        "project_id" bigint NOT NULL,
        "user_id" bigint NOT NULL,
        CONSTRAINT "UQ_PROJECT_MEMBERS_PROJECT_USER" UNIQUE ("project_id", "user_id"),
        CONSTRAINT "PK_PROJECT_MEMBERS" PRIMARY KEY ("id"),
        CONSTRAINT "FK_PROJECT_MEMBERS_PROJECT" FOREIGN KEY ("project_id")
          REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "FK_PROJECT_MEMBERS_USER" FOREIGN KEY ("user_id")
          REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_PROJECT_MEMBERS_USER" ON "project_members" ("user_id")`,
    );

    await queryRunner.query(
      `INSERT INTO "organizations" ("name", "create_by", "update_by")
       SELECT 'Organisation historique', 0, 0
       WHERE NOT EXISTS (
         SELECT 1 FROM "organizations" WHERE "name" = 'Organisation historique'
       )`,
    );

    await queryRunner.query(
      `INSERT INTO "organization_memberships" ("organization_id", "user_id", "role", "create_by", "update_by")
       SELECT organization."id", user_account."id",
         CASE user_account."role"::text
           WHEN 'ADMIN' THEN 'OWNER'
           WHEN 'MANAGER' THEN 'MANAGER'
           ELSE 'MEMBER'
         END::"public"."organization_memberships_role_enum", 0, 0
       FROM "users" user_account
       CROSS JOIN LATERAL (
         SELECT "id" FROM "organizations"
         WHERE "name" = 'Organisation historique'
         ORDER BY "id"
         LIMIT 1
       ) organization
       ON CONFLICT ("organization_id", "user_id") DO NOTHING`,
    );

    await queryRunner.query(
      `INSERT INTO "project_members" ("project_id", "user_id", "create_by", "update_by")
       SELECT DISTINCT task."project_id", task."owner_id", 0, 0
       FROM "tasks" task
       INNER JOIN "users" user_account ON user_account."id" = task."owner_id"
       WHERE task."owner_id" IS NOT NULL AND user_account."role"::text = 'MEMBER'
       ON CONFLICT ("project_id", "user_id") DO NOTHING`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "project_members"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "organization_memberships"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "organizations"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "public"."organization_memberships_role_enum"`);
  }
}
