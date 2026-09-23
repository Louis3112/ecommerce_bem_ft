import { execSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { Pool } from 'pg';

export const TEST_DATABASE_URL =
  process.env.E2E_DATABASE_URL ??
  'postgres://fp_manpro:fp_manpro@localhost:5432/fp_manpro_test';

export default async function setup(): Promise<void> {
  const url = new URL(TEST_DATABASE_URL);
  const database = url.pathname.replace(/^\//, '');

  if (database === '') {
    throw new Error('DATABASE_URL for the e2e suite must name a database');
  }

  const maintenanceUrl = new URL(TEST_DATABASE_URL);
  maintenanceUrl.pathname = '/postgres';

  const pool = new Pool({ connectionString: maintenanceUrl.toString() });

  try {
    const existing = await pool.query(
      'select 1 from pg_database where datname = $1',
      [database],
    );

    if (existing.rowCount === 0) {
      await pool.query(`create database "${database}"`);
      process.stdout.write(`e2e: created database ${database}\n`);
    }
  } finally {
    await pool.end();
  }

  rmSync('.tmp/uploads-e2e', { recursive: true, force: true });

  execSync('bunx drizzle-kit migrate', {
    cwd: process.cwd(),
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
    stdio: 'inherit',
  });

  process.stdout.write(`e2e: migrations applied to ${database}\n`);
}
