import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Revocable sessions (2026-12-27). Every JWT carries the version it was
 * issued under; raising the column ends all sessions of that account.
 * Default 0 matches tokens issued before this existed, so nobody is
 * signed out by the deploy itself.
 */
export class AddUserTokenVersion1788000000000 implements MigrationInterface {
  name = 'AddUserTokenVersion1788000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD COLUMN "token_version" integer NOT NULL DEFAULT 0`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "token_version"`);
  }
}
