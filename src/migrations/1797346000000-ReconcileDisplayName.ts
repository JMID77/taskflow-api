import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class ReconcileDisplayName1797346000000 implements MigrationInterface {
  name = 'ReconcileDisplayName1797346000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasTable('users')) || !(await queryRunner.hasColumn('users', 'display_name2'))) {
      return;
    }

    if (await queryRunner.hasColumn('users', 'display_name')) {
      await queryRunner.query(
        `UPDATE "users" SET "display_name" = "display_name2" WHERE NULLIF("display_name", '') IS NULL AND "display_name2" IS NOT NULL`,
      );
      await queryRunner.dropColumn('users', 'display_name2');
      return;
    }

    await queryRunner.renameColumn('users', 'display_name2', 'display_name');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasTable('users'))
      || !(await queryRunner.hasColumn('users', 'display_name'))
      || await queryRunner.hasColumn('users', 'display_name2')) {
      return;
    }

    await queryRunner.addColumn(
      'users',
      new TableColumn({
        name: 'display_name2',
        type: 'character varying',
        length: '100',
        isNullable: true,
      }),
    );
    await queryRunner.query(
      `UPDATE "users" SET "display_name2" = "display_name" WHERE "display_name2" IS NULL`,
    );
  }
}
