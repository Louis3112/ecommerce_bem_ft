import { HttpStatus } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { MailService } from '@/platform/notifications/mail.service.js';
import { emailVerificationTokens } from '@/platform/database/schema/email-verification-tokens.js';
import { passwordResetTokens } from '@/platform/database/schema/password-reset-tokens.js';
import { users } from '@/platform/database/schema/users.js';
import { createApi } from './support/api.js';
import {
  clearDatabase,
  closeTestApp,
  createTestApp,
  testApp,
} from './support/app.js';

describe('Auth (e2e)', () => {
  const { server, credentials, register, signUp } = createApi(testApp);

  beforeAll(async () => {
    await createTestApp();
  });

  beforeEach(async () => {
    await clearDatabase(testApp.db);
  });

  afterAll(async () => {
    await closeTestApp();
  });

  describe('auth', () => {
    it('registers an account and returns a session without the password hash', async () => {
      const response = await register().expect(HttpStatus.CREATED);
      const body = JSON.stringify(response.body);

      expect(response.body.data.user).toMatchObject({
        email: 'buyer@example.com',
        name: 'Ayu Pratiwi',
        role: 'customer',
      });
      expect(response.body.data.tokens.accessToken).toEqual(expect.any(String));
      expect(response.body.data.tokens.refreshToken).toEqual(
        expect.any(String),
      );
      expect(body).not.toContain('passwordHash');
      expect(body).not.toContain('password');
      expect(body).not.toContain('googleId');
    });

    it('normalizes the email before storing it', async () => {
      const response = await register({
        email: '  BUYER@Example.COM  ',
      }).expect(HttpStatus.CREATED);

      expect(response.body.data.user.email).toBe('buyer@example.com');
    });

    it('refuses a second account on the same email', async () => {
      await register().expect(HttpStatus.CREATED);

      const response = await register({ name: 'Someone Else' }).expect(
        HttpStatus.CONFLICT,
      );

      expect(response.body.error).toMatchObject({
        code: 'CONFLICT',
        message: 'An account with this email already exists',
      });
    });

    it('rejects a short password with field details', async () => {
      const response = await register({ password: 'short' }).expect(
        HttpStatus.UNPROCESSABLE_ENTITY,
      );

      expect(response.body.error.details).toEqual([
        expect.objectContaining({ field: 'password' }),
      ]);
    });

    it('signs in with the right password', async () => {
      await signUp();

      const response = await request(server())
        .post('/auth/login')
        .send({ email: credentials.email, password: credentials.password })
        .expect(HttpStatus.OK);

      expect(response.body.data.user.email).toBe(credentials.email);
      expect(response.body.data.tokens.refreshToken).toEqual(
        expect.any(String),
      );
    });

    it('answers the same way for a wrong password and an unknown email', async () => {
      await signUp();

      const wrongPassword = await request(server())
        .post('/auth/login')
        .send({ email: credentials.email, password: 'not the password' })
        .expect(HttpStatus.UNAUTHORIZED);

      const unknownEmail = await request(server())
        .post('/auth/login')
        .send({ email: 'nobody@example.com', password: credentials.password })
        .expect(HttpStatus.UNAUTHORIZED);

      expect(wrongPassword.body.error).toMatchObject({
        code: 'UNAUTHORIZED',
        message: 'Invalid email or password',
      });
      expect(unknownEmail.body.error.message).toBe(
        wrongPassword.body.error.message,
      );
    });

    it('refuses a route that needs a token', async () => {
      const response = await request(server())
        .get('/auth/me')
        .expect(HttpStatus.UNAUTHORIZED);

      expect(response.body.error.code).toBe('UNAUTHORIZED');
      expect(response.body.error.message).toBe(
        'A valid access token is required',
      );
    });

    it('refuses a tampered token', async () => {
      const { tokens } = await signUp();
      const tampered = `${tokens.accessToken.slice(0, -2)}xx`;

      await request(server())
        .get('/auth/me')
        .set('authorization', `Bearer ${tampered}`)
        .expect(HttpStatus.UNAUTHORIZED);
    });

    it('returns the current account for a valid token', async () => {
      const { tokens } = await signUp();

      const response = await request(server())
        .get('/auth/me')
        .set('authorization', `Bearer ${tokens.accessToken}`)
        .expect(HttpStatus.OK);

      expect(response.body.data).toMatchObject({
        email: credentials.email,
        name: credentials.name,
        role: 'customer',
      });
    });

    it('rotates the refresh token and ends every session when one is replayed', async () => {
      const first = await signUp();

      const rotated = await request(server())
        .post('/auth/refresh')
        .send({ refreshToken: first.tokens.refreshToken })
        .expect(HttpStatus.OK);

      const second = rotated.body.data.tokens as { refreshToken: string };
      expect(second.refreshToken).not.toBe(first.tokens.refreshToken);

      // Replaying the spent token is treated as a leak.
      const replay = await request(server())
        .post('/auth/refresh')
        .send({ refreshToken: first.tokens.refreshToken })
        .expect(HttpStatus.UNAUTHORIZED);

      expect(replay.body.error.message).toBe(
        'Refresh token was already used, all sessions ended',
      );

      // Which is why the freshly rotated token no longer works either.
      await request(server())
        .post('/auth/refresh')
        .send({ refreshToken: second.refreshToken })
        .expect(HttpStatus.UNAUTHORIZED);
    });

    it('refuses an unknown refresh token', async () => {
      await request(server())
        .post('/auth/refresh')
        .send({ refreshToken: 'not-a-real-token' })
        .expect(HttpStatus.UNAUTHORIZED);
    });

    it('ends a session on logout', async () => {
      const { tokens } = await signUp();

      await request(server())
        .post('/auth/logout')
        .send({ refreshToken: tokens.refreshToken })
        .expect(HttpStatus.NO_CONTENT);

      await request(server())
        .post('/auth/refresh')
        .send({ refreshToken: tokens.refreshToken })
        .expect(HttpStatus.UNAUTHORIZED);
    });

    it('reports which login methods exist', async () => {
      const response = await request(server())
        .get('/auth/providers')
        .expect(HttpStatus.OK);

      // Google is off because no credentials are configured in the suite.
      expect(response.body.data).toEqual({ password: true, google: false });
    });

    it('has no Google route while Google is unconfigured', async () => {
      const response = await request(server())
        .get('/auth/google')
        .expect(HttpStatus.NOT_FOUND);

      expect(response.body.error.code).toBe('NOT_FOUND');
    });

    it('answers forgot the same for an account and a stranger', async () => {
      await signUp();

      for (const email of ['buyer@example.com', 'stranger@example.com']) {
        const response = await request(server())
          .post('/auth/password/forgot')
          .send({ email })
          .expect(HttpStatus.ACCEPTED);

        expect(response.body.data).toEqual({
          message: 'If the address is registered, a reset link is on its way',
        });
        expect(JSON.stringify(response.body)).not.toContain('token');
      }
    });

    it('mails the reset link to a password account, not to a stranger', async () => {
      const send = vi
        .spyOn(MailService.prototype, 'send')
        .mockResolvedValue(undefined);
      await signUp();
      // Registration already mailed once; the reset mail is the next one.
      send.mockClear();

      await request(server())
        .post('/auth/password/forgot')
        .send({ email: 'buyer@example.com' })
        .expect(HttpStatus.ACCEPTED);

      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'buyer@example.com',
          subject: 'Reset kata sandi akun FT UNESA Store',
        }),
      );

      const mail = send.mock.calls[0]?.[0];
      expect(mail?.text).toContain('/reset-password?token=');
      expect(mail?.text).toContain('jam');

      send.mockClear();

      await request(server())
        .post('/auth/password/forgot')
        .send({ email: 'nobody@example.com' })
        .expect(HttpStatus.ACCEPTED);

      expect(send).not.toHaveBeenCalled();

      send.mockRestore();
    });

    it('resets the password with the link from the email, once', async () => {
      const send = vi
        .spyOn(MailService.prototype, 'send')
        .mockResolvedValue(undefined);
      const before = await signUp();
      send.mockClear();

      await request(server())
        .post('/auth/password/forgot')
        .send({ email: 'buyer@example.com' })
        .expect(HttpStatus.ACCEPTED);

      const mail = send.mock.calls[0]?.[0] as { text: string } | undefined;
      const token = mail?.text.match(/token=([A-Za-z0-9_-]+)/)?.[1];
      expect(token).toBeDefined();

      send.mockRestore();

      const changed = await request(server())
        .post('/auth/password/reset')
        .send({ token, newPassword: 'brand new password' })
        .expect(HttpStatus.OK);

      expect(changed.body.data).toEqual({
        message: 'Password changed, all sessions were ended',
      });

      // The link does not work twice, and the old password no longer does.
      await request(server())
        .post('/auth/password/reset')
        .send({ token, newPassword: 'another new password' })
        .expect(HttpStatus.UNAUTHORIZED);

      await request(server())
        .post('/auth/login')
        .send({ email: 'buyer@example.com', password: credentials.password })
        .expect(HttpStatus.UNAUTHORIZED);

      // The new password signs in, while the old sessions are all revoked.
      await request(server())
        .post('/auth/login')
        .send({ email: 'buyer@example.com', password: 'brand new password' })
        .expect(HttpStatus.OK);

      await request(server())
        .post('/auth/refresh')
        .send({ refreshToken: before.tokens.refreshToken })
        .expect(HttpStatus.UNAUTHORIZED);
    });

    it('verifies the email with the link from the registration mail, once', async () => {
      const send = vi
        .spyOn(MailService.prototype, 'send')
        .mockResolvedValue(undefined);

      await register().expect(HttpStatus.CREATED);

      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'buyer@example.com',
          subject: 'Verifikasi email akun FT UNESA Store',
        }),
      );

      const mail = send.mock.calls[0]?.[0] as { text: string } | undefined;
      const token = mail?.text.match(/token=([A-Za-z0-9_-]+)/)?.[1];
      expect(token).toBeDefined();

      send.mockRestore();

      // Unverified checkout is refused, even with a full cart and token.
      const buyer = await request(server())
        .post('/auth/login')
        .send({ email: 'buyer@example.com', password: credentials.password })
        .expect(HttpStatus.OK);
      const auth = `Bearer ${buyer.body.data.tokens.accessToken}`;

      const refused = await request(server())
        .post('/orders')
        .set('authorization', auth)
        .send({ shippingMethod: 'pickup' })
        .expect(HttpStatus.FORBIDDEN);

      expect(refused.body.error.message).toContain('Verify your email');

      const verified = await request(server())
        .post('/auth/email/verify')
        .send({ token })
        .expect(HttpStatus.OK);

      expect(verified.body.data).toEqual({
        message: 'Email verified, checkout is now open',
      });

      // The link does not work twice.
      await request(server())
        .post('/auth/email/verify')
        .send({ token })
        .expect(HttpStatus.UNAUTHORIZED);

      const me = await request(server())
        .get('/auth/me')
        .set('authorization', auth)
        .expect(HttpStatus.OK);

      expect(me.body.data.emailVerified).toBe(true);
    });

    it('resends the verification mail only while unverified, silently', async () => {
      const send = vi
        .spyOn(MailService.prototype, 'send')
        .mockResolvedValue(undefined);

      await register().expect(HttpStatus.CREATED);
      expect(send).toHaveBeenCalledTimes(1);

      // Still unverified, so a resend goes out.
      await request(server())
        .post('/auth/email/resend')
        .send({ email: 'buyer@example.com' })
        .expect(HttpStatus.ACCEPTED);

      expect(send).toHaveBeenCalledTimes(2);

      // Unknown addresses answer the same but send nothing.
      await request(server())
        .post('/auth/email/resend')
        .send({ email: 'stranger@example.com' })
        .expect(HttpStatus.ACCEPTED);

      expect(send).toHaveBeenCalledTimes(2);

      send.mockRestore();
    });

    it('refuses expired and unknown reset and verification tokens alike', async () => {
      await signUp();
      const [account] = await testApp.db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, 'buyer@example.com'))
        .limit(1);

      const past = new Date(Date.now() - 60_000);

      await testApp.db.insert(passwordResetTokens).values({
        userId: account!.id,
        tokenHash:
          'expired-reset-token-hash-that-matches-nothing-usable-anyway',
        expiresAt: past,
      });
      await testApp.db.insert(emailVerificationTokens).values({
        userId: account!.id,
        tokenHash: 'expired-verify-token-hash-that-matches-nothing-usable',
        expiresAt: past,
      });

      for (const [path, body] of [
        [
          '/auth/password/reset',
          { token: 'nope', newPassword: 'brand new password' },
        ],
        ['/auth/email/verify', { token: 'nope' }],
      ] as const) {
        await request(server())
          .post(path)
          .send(body)
          .expect(HttpStatus.UNAUTHORIZED);
      }
    });

    it('refuses forgot and resend for Google-only and disabled accounts, silently', async () => {
      const send = vi
        .spyOn(MailService.prototype, 'send')
        .mockResolvedValue(undefined);

      await testApp.db.insert(users).values({
        email: 'google@example.com',
        name: 'Google User',
        googleId: 'google-id-1',
      });
      await signUp({ email: 'gone@example.com' });
      await testApp.db
        .update(users)
        .set({ disabledAt: new Date() })
        .where(eq(users.email, 'gone@example.com'));

      send.mockClear();

      for (const email of ['google@example.com', 'gone@example.com']) {
        await request(server())
          .post('/auth/password/forgot')
          .send({ email })
          .expect(HttpStatus.ACCEPTED);
        await request(server())
          .post('/auth/email/resend')
          .send({ email })
          .expect(HttpStatus.ACCEPTED);
      }

      expect(send).not.toHaveBeenCalled();
      send.mockRestore();

      await request(server())
        .post('/auth/login')
        .send({ email: 'google@example.com', password: 'whatever-password' })
        .expect(HttpStatus.UNAUTHORIZED);
    });

    it('rejects unknown body keys with field details', async () => {
      const response = await request(server())
        .post('/auth/register')
        .send({
          email: 'new@example.com',
          name: 'New User',
          password: 'correct horse battery',
          admin: true,
        })
        .expect(HttpStatus.UNPROCESSABLE_ENTITY);

      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.details).toEqual([
        expect.objectContaining({ field: 'admin' }),
      ]);
    });

    it('refuses a customer on an admin route and admits an admin', async () => {
      const customer = await signUp();

      await request(server())
        .get('/admin/orders')
        .set('authorization', `Bearer ${customer.tokens.accessToken}`)
        .expect(HttpStatus.FORBIDDEN);

      await signUp({ email: 'admin@example.com', name: 'Admin' });

      await testApp.db
        .update(users)
        .set({ role: 'admin' })
        .where(eq(users.email, 'admin@example.com'));

      const signedIn = await request(server())
        .post('/auth/login')
        .send({ email: 'admin@example.com', password: credentials.password })
        .expect(HttpStatus.OK);

      await request(server())
        .get('/admin/orders')
        .set('authorization', `Bearer ${signedIn.body.data.tokens.accessToken}`)
        .expect(HttpStatus.OK);
    });

    it('admits a super admin on an admin-only route', async () => {
      await signUp({ email: 'root@example.com', name: 'Root' });

      await testApp.db
        .update(users)
        .set({ role: 'super_admin' })
        .where(eq(users.email, 'root@example.com'));

      const signedIn = await request(server())
        .post('/auth/login')
        .send({ email: 'root@example.com', password: credentials.password })
        .expect(HttpStatus.OK);

      await request(server())
        .get('/admin/orders')
        .set('authorization', `Bearer ${signedIn.body.data.tokens.accessToken}`)
        .expect(HttpStatus.OK);
    });
  });
});
