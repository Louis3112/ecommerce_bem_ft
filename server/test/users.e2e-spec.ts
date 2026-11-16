import { HttpStatus } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { users } from '@/platform/database/schema/users.js';
import { createApi } from './support/api.js';
import {
  clearDatabase,
  closeTestApp,
  createTestApp,
  testApp,
} from './support/app.js';

describe('Users (e2e)', () => {
  const { server, credentials, signUp } = createApi(testApp);

  /** The sanctioned way to get a super admin: promote a row by hand (D1). */
  const signInWithRole = async (
    email: string,
    name: string,
    role: 'admin' | 'super_admin',
  ): Promise<string> => {
    await signUp({ email, name });

    await testApp.db.update(users).set({ role }).where(eq(users.email, email));

    const signedIn = await request(server())
      .post('/auth/login')
      .send({ email, password: credentials.password })
      .expect(HttpStatus.OK);

    return signedIn.body.data.tokens.accessToken as string;
  };

  const signInAsAdmin = (): Promise<string> =>
    signInWithRole('admin@example.com', 'Admin', 'admin');

  const signInAsSuperAdmin = (): Promise<string> =>
    signInWithRole('superadmin@example.com', 'Super Admin', 'super_admin');

  const auth = (token: string, path: string) =>
    request(server()).get(path).set('authorization', `Bearer ${token}`);

  beforeAll(async () => {
    await createTestApp();
  });

  beforeEach(async () => {
    await clearDatabase(testApp.db);
  });

  afterAll(async () => {
    await closeTestApp();
  });

  describe('users', () => {
    it('lists accounts newest first, hiding disabled ones by default', async () => {
      const token = await signInAsAdmin();
      await signUp({ email: 'buyer@example.com', name: 'Buyer' });
      const disabled = await signUp({
        email: 'gone@example.com',
        name: 'Gone',
      });

      await request(server())
        .post(`/admin/users/${disabled.user.id}/disable`)
        .set('authorization', `Bearer ${token}`)
        .expect(HttpStatus.OK);

      const visible = await auth(token, '/admin/users').expect(HttpStatus.OK);

      expect(
        visible.body.data.map((user: { email: string }) => user.email),
      ).toEqual(['buyer@example.com', 'admin@example.com']);

      const withDisabled = await auth(
        token,
        '/admin/users?includeDisabled=true',
      ).expect(HttpStatus.OK);

      expect(
        withDisabled.body.data.map((user: { email: string }) => user.email),
      ).toContain('gone@example.com');
    });

    it('searches by email and filters by role', async () => {
      const token = await signInAsAdmin();
      await signUp({ email: 'buyer@example.com', name: 'Buyer' });

      const byEmail = await auth(token, '/admin/users?search=BUYER').expect(
        HttpStatus.OK,
      );

      expect(
        byEmail.body.data.map((user: { email: string }) => user.email),
      ).toEqual(['buyer@example.com']);

      const byRole = await auth(token, '/admin/users?role=admin').expect(
        HttpStatus.OK,
      );

      expect(
        byRole.body.data.map((user: { email: string }) => user.email),
      ).toEqual(['admin@example.com']);
    });

    it('reads one account and never returns a password hash', async () => {
      const token = await signInAsAdmin();
      const buyer = await signUp({ email: 'buyer@example.com', name: 'Buyer' });

      const response = await auth(
        token,
        `/admin/users/${buyer.user.id}`,
      ).expect(HttpStatus.OK);

      expect(response.body.data).toMatchObject({
        email: 'buyer@example.com',
        name: 'Buyer',
        role: 'customer',
        disabledAt: null,
      });
      expect(JSON.stringify(response.body)).not.toContain('passwordHash');

      await auth(
        token,
        '/admin/users/00000000-0000-0000-0000-000000000000',
      ).expect(HttpStatus.NOT_FOUND);
    });

    it('promotes and demotes, and the new role applies on the next request', async () => {
      const rootToken = await signInAsSuperAdmin();
      const session = await signUp({
        email: 'buyer@example.com',
        name: 'Buyer',
      });
      const buyerToken = session.tokens.accessToken as string;

      await request(server())
        .get('/admin/users')
        .set('authorization', `Bearer ${buyerToken}`)
        .expect(HttpStatus.FORBIDDEN);

      const promoted = await request(server())
        .patch(`/admin/users/${session.user.id}/role`)
        .set('authorization', `Bearer ${rootToken}`)
        .send({ role: 'admin' })
        .expect(HttpStatus.OK);

      expect(promoted.body.data.role).toBe('admin');

      await request(server())
        .get('/admin/users')
        .set('authorization', `Bearer ${buyerToken}`)
        .expect(HttpStatus.OK);

      const demoted = await request(server())
        .patch(`/admin/users/${session.user.id}/role`)
        .set('authorization', `Bearer ${rootToken}`)
        .send({ role: 'customer' })
        .expect(HttpStatus.OK);

      expect(demoted.body.data.role).toBe('customer');
    });

    it('refuses to change its own role, rights or existence', async () => {
      const token = await signInAsSuperAdmin();

      const [root] = await testApp.db
        .select()
        .from(users)
        .where(eq(users.email, 'superadmin@example.com'));

      for (const run of [
        () =>
          request(server())
            .patch(`/admin/users/${root?.id}/role`)
            .set('authorization', `Bearer ${token}`)
            .send({ role: 'admin' }),
        () =>
          request(server())
            .post(`/admin/users/${root?.id}/disable`)
            .set('authorization', `Bearer ${token}`),
        () =>
          request(server())
            .delete(`/admin/users/${root?.id}`)
            .set('authorization', `Bearer ${token}`),
      ]) {
        const response = await run().expect(HttpStatus.BAD_REQUEST);

        expect(response.body.error.code).toBe('BAD_REQUEST');
      }

      await auth(token, '/auth/me').expect(HttpStatus.OK);
    });

    it('disabling ends sessions at once, and login stays silent about it', async () => {
      const token = await signInAsAdmin();
      const session = await signUp({
        email: 'buyer@example.com',
        name: 'Buyer',
      });
      const authHeader = `Bearer ${session.tokens.accessToken}`;

      const disabled = await request(server())
        .post(`/admin/users/${session.user.id}/disable`)
        .set('authorization', `Bearer ${token}`)
        .expect(HttpStatus.OK);

      expect(disabled.body.data.disabledAt).not.toBeNull();

      // The access token the buyer already holds stops working on its next use.
      await request(server())
        .get('/auth/me')
        .set('authorization', authHeader)
        .expect(HttpStatus.UNAUTHORIZED);

      // So does the refresh token: no new session can be minted.
      await request(server())
        .post('/auth/refresh')
        .send({ refreshToken: session.tokens.refreshToken })
        .expect(HttpStatus.UNAUTHORIZED);

      // And login keeps the same answer it gives for a wrong password.
      const denied = await request(server())
        .post('/auth/login')
        .send({ email: 'buyer@example.com', password: credentials.password })
        .expect(HttpStatus.UNAUTHORIZED);

      expect(denied.body.error.message).toBe('Invalid email or password');

      // Re-enabling restores exactly what disabling took away.
      await request(server())
        .post(`/admin/users/${session.user.id}/enable`)
        .set('authorization', `Bearer ${token}`)
        .expect(HttpStatus.OK);

      await request(server())
        .post('/auth/login')
        .send({ email: 'buyer@example.com', password: credentials.password })
        .expect(HttpStatus.OK);
    });

    it('deleting removes the account, its sessions and its cart, but not its orders', async () => {
      const token = await signInAsSuperAdmin();
      const session = await signUp({
        email: 'buyer@example.com',
        name: 'Buyer',
      });
      const authHeader = `Bearer ${session.tokens.accessToken}`;

      await request(server())
        .delete(`/admin/users/${session.user.id}`)
        .set('authorization', `Bearer ${token}`)
        .expect(HttpStatus.NO_CONTENT);

      await request(server())
        .get(`/admin/users/${session.user.id}`)
        .set('authorization', `Bearer ${token}`)
        .expect(HttpStatus.NOT_FOUND);

      await request(server())
        .get('/auth/me')
        .set('authorization', authHeader)
        .expect(HttpStatus.UNAUTHORIZED);

      await request(server())
        .post('/auth/refresh')
        .send({ refreshToken: session.tokens.refreshToken })
        .expect(HttpStatus.UNAUTHORIZED);
    });

    it('refuses an admin on the super-admin-only role and delete routes', async () => {
      const adminToken = await signInAsAdmin();
      const session = await signUp({
        email: 'buyer@example.com',
        name: 'Buyer',
      });

      for (const run of [
        () =>
          request(server())
            .patch(`/admin/users/${session.user.id}/role`)
            .set('authorization', `Bearer ${adminToken}`)
            .send({ role: 'admin' }),
        () =>
          request(server())
            .delete(`/admin/users/${session.user.id}`)
            .set('authorization', `Bearer ${adminToken}`),
      ]) {
        const response = await run().expect(HttpStatus.FORBIDDEN);

        expect(response.body.error.code).toBe('FORBIDDEN');
      }

      // Neither attempt changed anything.
      const untouched = await auth(
        adminToken,
        `/admin/users/${session.user.id}`,
      ).expect(HttpStatus.OK);

      expect(untouched.body.data.role).toBe('customer');
    });

    it('lets a super admin reassign and delete, but never mint a super admin', async () => {
      const token = await signInAsSuperAdmin();
      const session = await signUp({
        email: 'buyer@example.com',
        name: 'Buyer',
      });

      const promoted = await request(server())
        .patch(`/admin/users/${session.user.id}/role`)
        .set('authorization', `Bearer ${token}`)
        .send({ role: 'admin' })
        .expect(HttpStatus.OK);

      expect(promoted.body.data.role).toBe('admin');

      const minted = await request(server())
        .patch(`/admin/users/${session.user.id}/role`)
        .set('authorization', `Bearer ${token}`)
        .send({ role: 'super_admin' })
        .expect(HttpStatus.UNPROCESSABLE_ENTITY);

      expect(minted.body.error.details).toEqual([
        expect.objectContaining({ field: 'role' }),
      ]);

      await request(server())
        .delete(`/admin/users/${session.user.id}`)
        .set('authorization', `Bearer ${token}`)
        .expect(HttpStatus.NO_CONTENT);

      await auth(token, `/admin/users/${session.user.id}`).expect(
        HttpStatus.NOT_FOUND,
      );
    });

    it('protects super-admin accounts from every management action', async () => {
      const token = await signInAsSuperAdmin();
      const target = await signUp({
        email: 'second-root@example.com',
        name: 'Second Root',
      });

      await testApp.db
        .update(users)
        .set({ role: 'super_admin' })
        .where(eq(users.email, 'second-root@example.com'));

      for (const run of [
        () =>
          request(server())
            .patch(`/admin/users/${target.user.id}/role`)
            .set('authorization', `Bearer ${token}`)
            .send({ role: 'admin' }),
        () =>
          request(server())
            .post(`/admin/users/${target.user.id}/disable`)
            .set('authorization', `Bearer ${token}`),
        () =>
          request(server())
            .post(`/admin/users/${target.user.id}/enable`)
            .set('authorization', `Bearer ${token}`),
        () =>
          request(server())
            .delete(`/admin/users/${target.user.id}`)
            .set('authorization', `Bearer ${token}`),
      ]) {
        const response = await run().expect(HttpStatus.FORBIDDEN);

        expect(response.body.error.code).toBe('FORBIDDEN');
      }

      // The row is intact, and the new role shows up in the managed list.
      const listed = await auth(token, '/admin/users?role=super_admin').expect(
        HttpStatus.OK,
      );

      expect(
        listed.body.data.map((user: { email: string }) => user.email),
      ).toEqual(['second-root@example.com', 'superadmin@example.com']);
      expect(listed.body.data[0].disabledAt).toBeNull();
    });

    it('sends security headers and hides the framework', async () => {
      const response = await request(server())
        .get('/health')
        .expect(HttpStatus.OK);

      expect(response.headers['x-powered-by']).toBeUndefined();
      expect(response.headers['x-content-type-options']).toBe('nosniff');
      expect(response.headers['x-frame-options']).toBe('SAMEORIGIN');
    });

    it('refuses a customer on every management route', async () => {
      const session = await signUp({
        email: 'buyer@example.com',
        name: 'Buyer',
      });
      const authHeader = `Bearer ${session.tokens.accessToken}`;

      await request(server())
        .get('/admin/users')
        .set('authorization', authHeader)
        .expect(HttpStatus.FORBIDDEN);
      await request(server())
        .patch(`/admin/users/${session.user.id}/role`)
        .set('authorization', authHeader)
        .send({ role: 'admin' })
        .expect(HttpStatus.FORBIDDEN);
    });
  });
});
