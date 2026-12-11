import { MigrationInterface, QueryRunner } from "typeorm";

export class Init1796988224912 implements MigrationInterface {
    name = 'Init1796988224912'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" ADD "display_name2" character varying(100)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "display_name2"`);
    }

}
