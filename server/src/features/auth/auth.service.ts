import { createHash, randomBytes } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import type { Profile } from 'passport-google-oauth20';
import * as argon2 from 'argon2';
import { ApiException } from '@/shared/http/exception.js';
import type { UserRow } from '@/platform/database/schema/users.js';
import type {
  AuthSessionDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
} from './dto/auth.dto.js';
import { TokenService } from './tokens/token.service.js';
import { toUserDto } from '@/features/users/dto/user.dto.js';
import { UsersService } from '@/features/users/users.service.js';
import { SettingsService } from '@/platform/settings/settings.service.js';
import { AuthNotificationsService } from './auth-notifications.service.js';

const INVALID_CREDENTIALS = 'Invalid email or password';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly users: UsersService,
    private readonly tokens: TokenService,
    private readonly settings: SettingsService,
    private readonly notifications: AuthNotificationsService,
  ) {}

  async register(input: RegisterDto): Promise<AuthSessionDto> {
    const existing = await this.users.findByEmail(input.email);

    if (existing) {
      throw ApiException.conflict('An account with this email already exists');
    }

    const user = await this.users.create({
      email: input.email,
      name: input.name,
      passwordHash: await argon2.hash(input.password),
    });

    try {
      await this.sendVerificationMail(user.id, user.email);
    } catch (error) {
      this.logger.warn(
        `Verification mail for ${user.email} failed: ${(error as Error).message}`,
      );
    }

    return this.issueSession(user);
  }

  /**
   * Verifies the address behind a token. Unknown, used and expired links share
   * one answer, so no probe can tell which of the three a link is.
   */
  async verifyEmail(token: string): Promise<void> {
    const candidate = await this.users.consumeEmailVerificationToken(
      createHash('sha256').update(token).digest('hex'),
      new Date(),
    );

    if (!candidate) {
      throw ApiException.unauthorized(
        'This verification link is invalid, already used, or has expired',
      );
    }

    await this.users.markEmailVerified(candidate.userId);
    this.logger.log(`Verified email for user ${candidate.userId}`);
  }

  /**
   * Re-sends the verification mail to a password account that is still
   * unverified. Verified accounts, unknown addresses and Google accounts share
   * the same silent return, so the endpoint cannot probe for registered emails.
   */
  async resendVerification(email: string): Promise<void> {
    const user = await this.users.findByEmail(email);

    if (!user || user.emailVerifiedAt !== null || user.passwordHash === null) {
      return;
    }

    if (user.disabledAt !== null) {
      return;
    }

    await this.sendVerificationMail(user.id, user.email);
  }

  /**
   * Mints a 24 hour verification link and mails it. Split out because three
   * callers need it: registration, resend, and the Google-link case below.
   */
  private async sendVerificationMail(
    userId: string,
    email: string,
  ): Promise<void> {
    const rawToken = randomBytes(32).toString('base64url');

    await this.users.storeEmailVerificationToken({
      userId,
      tokenHash: createHash('sha256').update(rawToken).digest('hex'),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    await this.notifications.emailVerificationRequest(email, rawToken);
  }

  async login(input: LoginDto): Promise<AuthSessionDto> {
    const user = await this.users.findByEmail(input.email);

    if (user?.disabledAt) {
      throw ApiException.unauthorized(INVALID_CREDENTIALS);
    }
    const matches =
      user?.passwordHash !== null &&
      user?.passwordHash !== undefined &&
      (await argon2.verify(user.passwordHash, input.password));

    if (!user || !matches) {
      throw ApiException.unauthorized(INVALID_CREDENTIALS);
    }

    return this.issueSession(user);
  }

  async refresh(rawToken: string): Promise<AuthSessionDto> {
    const stored = await this.tokens.findByRawToken(rawToken);

    if (!stored) {
      throw ApiException.unauthorized('Invalid refresh token');
    }

    if (stored.revokedAt !== null) {
      await this.tokens.revokeAllForUser(stored.userId);
      this.logger.warn(
        `Refresh replay for user ${stored.userId}: all sessions ended`,
      );
      throw ApiException.unauthorized(
        'Refresh token was already used, all sessions ended',
      );
    }

    if (stored.expiresAt.getTime() <= Date.now()) {
      await this.tokens.revoke(stored.id);
      throw ApiException.unauthorized('Refresh token has expired');
    }

    const user = await this.users.findById(stored.userId);

    if (!user) {
      await this.tokens.revoke(stored.id);
      throw ApiException.unauthorized('Account no longer exists');
    }

    if (user.disabledAt !== null) {
      await this.tokens.revoke(stored.id);
      throw ApiException.unauthorized('This account has been disabled');
    }

    return {
      user: toUserDto(user),
      tokens: await this.tokens.rotate(stored.id, user),
    };
  }

  async logout(rawToken: string): Promise<void> {
    const stored = await this.tokens.findByRawToken(rawToken);

    if (stored && stored.revokedAt === null) {
      await this.tokens.revoke(stored.id);
    }
  }

  /**
   * Google sign in. An account is matched by provider id first, then by verified
   * email so a password account can also use Google. An unverified Google email
   * is never trusted for that link, otherwise anyone able to set an unverified
   * address at the provider could take over an existing account.
   */
  async signInWithGoogle(profile: Profile): Promise<UserRow> {
    const email = profile.emails?.[0];
    const googleId = profile.id;

    if (!email?.value) {
      throw ApiException.unauthorized(
        'The Google account did not share an email address',
      );
    }

    if (email.verified !== true) {
      throw ApiException.unauthorized(
        'The Google account email address is not verified',
      );
    }

    const normalizedEmail = email.value.trim().toLowerCase();
    const byGoogleId = await this.users.findByGoogleId(googleId);

    if (byGoogleId?.disabledAt) {
      throw ApiException.unauthorized('This account has been disabled');
    }

    if (byGoogleId) {
      return byGoogleId;
    }

    const byEmail = await this.users.findByEmail(normalizedEmail);

    if (byEmail?.disabledAt) {
      throw ApiException.unauthorized('This account has been disabled');
    }

    if (byEmail) {
      return this.users.linkGoogleId(byEmail.id, googleId);
    }

    return this.users.create({
      email: normalizedEmail,
      name: profile.displayName?.trim() || normalizedEmail,
      googleId,
      emailVerifiedAt: new Date(),
    });
  }

  /**
   * Mails a reset link to an eligible password account. Unknown addresses,
   * disabled accounts and Google only logins land on the same reply, so no
   * probe can tell them apart.
   */
  async requestPasswordReset(email: string): Promise<void> {
    const eligible = await this.users.findEligibleForPasswordReset(email);

    if (eligible === null) {
      return;
    }

    const ttlMinutes = await this.settings.passwordResetTtlMinutes();

    const { rawToken } = await this.issueToken(eligible.id, ttlMinutes);

    await this.notifications.passwordResetRequest(
      eligible.email,
      rawToken,
      ttlMinutes / 60,
    );
  }

  /**
   * Consumes a reset token: only first use inside the window succeeds.
   * Fetching and marking the row in one statement is what makes that true
   * under concurrent requests, so two parallel uses cannot both win.
   */
  async resetPassword(input: ResetPasswordDto): Promise<void> {
    const candidate = await this.users.consumePasswordResetToken(
      createHash('sha256').update(input.token).digest('hex'),
      new Date(),
    );

    if (!candidate) {
      throw ApiException.unauthorized(
        'This reset link is invalid, already used, or has expired',
      );
    }

    await this.users.setPasswordHash(
      candidate.userId,
      await argon2.hash(input.newPassword),
    );
    await this.tokens.revokeAllForUser(candidate.userId);
    this.logger.log(`Reset password for user ${candidate.userId}`);
  }

  /**
   * Mints the link token and stores only its hash. The reset email and the
   * database window share the same TTL because both read it here, not twice.
   */
  private async issueToken(
    userId: string,
    ttlMinutes: number,
  ): Promise<{ rawToken: string }> {
    const rawToken = randomBytes(32).toString('base64url');

    await this.users.storePasswordResetToken({
      userId,
      tokenHash: createHash('sha256').update(rawToken).digest('hex'),
      expiresAt: new Date(Date.now() + ttlMinutes * 60_000),
    });

    return { rawToken };
  }

  async issueSession(user: UserRow): Promise<AuthSessionDto> {
    if (user.disabledAt !== null) {
      throw ApiException.unauthorized('This account has been disabled');
    }

    return {
      user: toUserDto(user),
      tokens: await this.tokens.issue(user),
    };
  }

  async profile(userId: string): Promise<UserRow> {
    return this.users.requireById(userId);
  }
}
