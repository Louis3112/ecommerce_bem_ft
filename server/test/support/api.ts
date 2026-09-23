import { eq } from 'drizzle-orm';
import request from 'supertest';
import { HttpStatus } from '@nestjs/common';
import { users } from '@/platform/database/schema/users.js';
import type { TestApp } from './app.js';

export const credentials = {
  email: 'buyer@example.com',
  name: 'Ayu Pratiwi',
  password: 'correct horse battery',
};

/** A published product with two variants, one sold out, and one image. */
export const hoodie = {
  name: 'Faculty Hoodie',
  basePrice: 149000,
  description: 'Heavyweight cotton',
  variants: [
    { size: 'S', color: 'Black', stock: 8 },
    { size: 'M', color: 'Black', stock: 0 },
  ],
  images: [{ url: 'https://cdn.example.com/hoodie-front.webp', alt: 'Front' }],
};

/** A real 1x1 PNG, so the upload path is exercised with actual bytes. */
export const tinyPng = (): Buffer =>
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
    'base64',
  );

/**
 * A real photo-like JPEG, deterministic so compression stays comparable across
 * runs. Generated where it is used, never committed.
 */
export const photoJpeg = (): Promise<Buffer> =>
  import('sharp').then(({ default: sharp }) =>
    sharp({
      create: {
        width: 2000,
        height: 1500,
        channels: 3,
        background: { r: 180, g: 40, b: 60 },
      },
    })
      .jpeg({ quality: 95 })
      .toBuffer(),
  );

/**
 * The requests every e2e file needs, built against the running app. Keeping them
 * here is what lets each spec file stay about its own feature.
 */
export function createApi(testApp: TestApp) {
  const register = (overrides: Partial<typeof credentials> = {}) =>
    request(testApp.server())
      .post('/auth/register')
      .send({ ...credentials, ...overrides });

  const signUp = async (overrides: Partial<typeof credentials> = {}) => {
    const email = overrides.email ?? credentials.email;
    const response = await register(overrides).expect(HttpStatus.CREATED);

    // Registration mails a verification link but checkout requires the flag,
    // so the helper verifies straight through the token table instead of
    // parsing mail. Tests about the mail itself spy on MailService instead.
    const [account] = await testApp.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (account) {
      await testApp.db
        .update(users)
        .set({ emailVerifiedAt: new Date() })
        .where(eq(users.id, account.id));
    }

    return {
      user: response.body.data.user as {
        id: string;
        email: string;
        role: string;
      },
      tokens: response.body.data.tokens as {
        accessToken: string;
        refreshToken: string;
      },
    };
  };

  /** Idempotent: called more than once by some tests, so an existing account is fine. */
  const adminToken = async (): Promise<string> => {
    const registered = await register({
      email: 'admin@example.com',
      name: 'Admin',
    });

    if (
      registered.status !== HttpStatus.CREATED &&
      registered.status !== HttpStatus.CONFLICT
    ) {
      throw new Error(`registering the admin answered ${registered.status}`);
    }

    await testApp.db
      .update(users)
      .set({ role: 'admin' })
      .where(eq(users.email, 'admin@example.com'));

    const login = await request(testApp.server())
      .post('/auth/login')
      .send({ email: 'admin@example.com', password: credentials.password })
      .expect(HttpStatus.OK);

    return login.body.data.tokens.accessToken as string;
  };

  const createProduct = (token: string, body: Record<string, unknown> = {}) =>
    request(testApp.server())
      .post('/admin/products')
      .set('authorization', `Bearer ${token}`)
      .send({ ...hoodie, status: 'published', ...body });

  return {
    server: () => testApp.server(),
    credentials,
    register,
    signUp,
    adminToken,
    createProduct,
    tinyPng,
    photoJpeg,
  };
}
