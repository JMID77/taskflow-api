import { MigrationInterface, QueryRunner } from 'typeorm';

export class BaselineSchema1796000000000 implements MigrationInterface {
  name = 'BaselineSchema1796000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE IF NOT EXISTS "projects" ("create_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "update_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "create_by" integer NOT NULL, "update_by" integer NOT NULL, "id" BIGSERIAL NOT NULL, "name" character varying(250) NOT NULL, "manager_id" bigint NOT NULL, CONSTRAINT "UQ_PROJECTS_MANAGER_NAME" UNIQUE ("manager_id", "name"), CONSTRAINT "PK_6271df0a7aed1d6c0691ce6ac50" PRIMARY KEY ("id"))`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_PROJECTS_NAME" ON "projects" ("name")`);
    await queryRunner.query(`DO $$ BEGIN CREATE TYPE "public"."users_role_enum" AS ENUM('ADMIN', 'MEMBER', 'MANAGER'); EXCEPTION WHEN duplicate_object THEN NULL; END $$`);
    await queryRunner.query(`CREATE TABLE IF NOT EXISTS "users" ("create_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "update_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "create_by" integer NOT NULL, "update_by" integer NOT NULL, "id" BIGSERIAL NOT NULL, "email" character varying(255) NOT NULL, "password_hash" character varying, "display_name" character varying(100), "role" "public"."users_role_enum" NOT NULL DEFAULT 'MEMBER', "email_verified" boolean NOT NULL DEFAULT false, "email_verified_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`);
    await queryRunner.query(`DO $$ BEGIN CREATE TYPE "public"."tasks_status_enum" AS ENUM('TODO', 'IN_PROGRESS', 'DONE'); EXCEPTION WHEN duplicate_object THEN NULL; END $$`);
    await queryRunner.query(`CREATE TABLE IF NOT EXISTS "tasks" ("create_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "update_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "create_by" integer NOT NULL, "update_by" integer NOT NULL, "id" BIGSERIAL NOT NULL, "title" character varying(200) NOT NULL, "description" text, "status" "public"."tasks_status_enum" NOT NULL DEFAULT 'TODO', "due_date" TIMESTAMP WITH TIME ZONE, "project_id" bigint NOT NULL, "owner_id" bigint, CONSTRAINT "UQ_TASKS_PROJECT_TITLE" UNIQUE ("project_id", "title"), CONSTRAINT "PK_8d12ff38fcc62aaba2cab748772" PRIMARY KEY ("id"))`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_TASKS_OWNER" ON "tasks" ("owner_id")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_TASKS_STATUS" ON "tasks" ("status")`);
    await queryRunner.query(`DO $$ BEGIN CREATE TYPE "public"."auth_token_type_enum" AS ENUM('EMAIL_VERIFICATION', 'PASSWORD_RESET'); EXCEPTION WHEN duplicate_object THEN NULL; END $$`);
    await queryRunner.query(`CREATE TABLE IF NOT EXISTS "auth_token" ("create_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "update_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "create_by" integer NOT NULL, "update_by" integer NOT NULL, "id" SERIAL NOT NULL, "userId" bigint NOT NULL, "type" "public"."auth_token_type_enum" NOT NULL, "tokenHash" character varying NOT NULL, "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL, "usedAt" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_4572ff5d1264c4a523f01aa86a0" PRIMARY KEY ("id"))`);
    await queryRunner.query(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_7634f50cfa7ac8e4e4d5f31e35" ON "auth_token" ("tokenHash")`);
    await queryRunner.query(`CREATE TABLE IF NOT EXISTS "sessions" ("id" text NOT NULL, "user_id" text NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "last_active_at" TIMESTAMP WITH TIME ZONE NOT NULL, "mfa" text, "metadata" jsonb, CONSTRAINT "PK_3238ef96f18b355b671619111bc" PRIMARY KEY ("id"))`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "sessions_expires_at_idx" ON "sessions" ("expires_at")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "sessions_user_id_idx" ON "sessions" ("user_id")`);
    await queryRunner.query(`DO $$ BEGIN ALTER TABLE "projects" ADD CONSTRAINT "FK_87bd52575ded2be008b89dd7b21" FOREIGN KEY ("manager_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION; EXCEPTION WHEN duplicate_object THEN NULL; END $$`);
    await queryRunner.query(`DO $$ BEGIN ALTER TABLE "tasks" ADD CONSTRAINT "FK_9eecdb5b1ed8c7c2a1b392c28d4" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION; EXCEPTION WHEN duplicate_object THEN NULL; END $$`);
    await queryRunner.query(`DO $$ BEGIN ALTER TABLE "tasks" ADD CONSTRAINT "FK_0631c1eb8316f8af361cf14eb85" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION; EXCEPTION WHEN duplicate_object THEN NULL; END $$`);
    await queryRunner.query(`DO $$ BEGIN ALTER TABLE "auth_token" ADD CONSTRAINT "FK_5a326267f11b44c0d62526bc718" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION; EXCEPTION WHEN duplicate_object THEN NULL; END $$`);
  }

  public async down(): Promise<void> {
    throw new Error('The schema baseline is intentionally irreversible to protect databases that already contain data.');
  }
}
