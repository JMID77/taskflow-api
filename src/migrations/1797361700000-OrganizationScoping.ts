import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizationScoping1797361700000 implements MigrationInterface {
  name = 'OrganizationScoping1797361700000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DO $$ BEGIN
        CREATE TYPE "public"."users_system_role_enum" AS ENUM('USER', 'SYSTEM');
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$`,
    );
    await queryRunner.query(
      `ALTER TABLE "users"
       ADD COLUMN IF NOT EXISTS "system_role" "public"."users_system_role_enum" NOT NULL DEFAULT 'USER'`,
    );

    await queryRunner.query(
      `ALTER TABLE "projects" ADD COLUMN IF NOT EXISTS "organization_id" bigint`,
    );
    await queryRunner.query(
      `UPDATE "projects"
       SET "organization_id" = (
         SELECT "id" FROM "organizations"
         WHERE "name" = 'Organisation historique'
         ORDER BY "id"
         LIMIT 1
       )
       WHERE "organization_id" IS NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "projects" ALTER COLUMN "organization_id" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "projects" DROP CONSTRAINT IF EXISTS "UQ_PROJECTS_MANAGER_NAME"`,
    );
    await queryRunner.query(
      `DO $$ BEGIN
        ALTER TABLE "projects"
          ADD CONSTRAINT "UQ_PROJECTS_ORG_MANAGER_NAME"
          UNIQUE ("organization_id", "manager_id", "name");
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$`,
    );
    await queryRunner.query(
      `DO $$ BEGIN
        ALTER TABLE "projects"
          ADD CONSTRAINT "FK_PROJECTS_ORGANIZATION"
          FOREIGN KEY ("organization_id") REFERENCES "organizations"("id")
          ON DELETE RESTRICT ON UPDATE NO ACTION;
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_PROJECTS_ORGANIZATION" ON "projects" ("organization_id")`,
    );
  }

  public async down(): Promise<void> {
    throw new Error(
      'Organization scoping is irreversible because projects and system roles may depend on the new columns.',
    );
  }
}
