import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

const TEST_DATABASE_URL =
  process.env.E2E_DATABASE_URL ??
  'postgres://fp_manpro:fp_manpro@localhost:5432/fp_manpro_test';

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    fileParallelism: false,
    globalSetup: ['./test/global-setup.ts'],
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: TEST_DATABASE_URL,
      JWT_ACCESS_SECRET: 'e2e-access-secret-that-is-long-enough-for-validation',
      PAYMENT_BANK_NAME: 'BCA',
      PAYMENT_ACCOUNT_NUMBER: '1234567890',
      PAYMENT_ACCOUNT_NAME: 'FT UNESA Store',
      STORAGE_LOCAL_DIR: '.tmp/uploads-e2e',
      STORAGE_PUBLIC_URL: 'http://localhost:3000/uploads',
      ADMIN_NOTIFICATION_EMAIL: 'store@example.com',
      FRONTEND_URL: 'http://localhost:5173',
      PAKASIR_SLUG: 'test-slug',
      PAKASIR_API_KEY: 'test-key',
      PAKASIR_WEBHOOK_SECRET: '',
    },
  },
});
