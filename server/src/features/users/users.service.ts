import { Inject, Injectable } from '@nestjs/common';
import { and, count, desc, eq, gt, isNull, sql } from 'drizzle-orm';
import { ApiException } from '@/shared/http/exception.js';
import { escapeLikePattern } from '@/shared/text/like.js';
import type { Database } from '@/platform/database/database.tokens.js';
import { DATABASE } from '@/platform/database/database.tokens.js';
import { emailVerificationTokens } from '@/platform/database/schema/email-verification-tokens.js';
import type { NewUserRow, UserRow } from '@/platform/database/schema/users.js';
import { users } from '@/platform/database/schema/users.js';
import { passwordResetTokens } from '@/platform/database/schema/password-reset-tokens.js';

@Injectable()
export class UsersService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  findById(id: string): Promise<UserRow | undefined> {
    return this.db.query.users.findFirst({ where: eq(users.id, id) });
  }

  /**
   * The row behind an authenticated request. Controllers pass
   * `AuthenticatedUser`; services that need email, name or flags re-read
   * here, so the pipeline shape never leaks the users table outward.
   */
  async requireById(id: string): Promise<UserRow> {
    const user = await this.findById(id);

    if (!user) {
      throw ApiException.unauthorized('This account no longer exists');
    }

    return user;
  }

  findByEmail(email: string): Promise<UserRow | undefined> {
    return this.db.query.users.findFirst({ where: eq(users.email, email) });
  }

  findByGoogleId(googleId: string): Promise<UserRow | undefined> {
    return this.db.query.users.findFirst({
      where: eq(users.googleId, googleId),
    });
  }

  async create(values: NewUserRow): Promise<UserRow> {
    const [created] = await this.db.insert(users).values(values).returning();

    if (!created) {
      throw new Error('insert into users returned no row');
    }

    return created;
  }

  async list(options: {
    page: number;
    perPage: number;
    search?: string;
    role?: UserRow['role'];
    includeDisabled?: boolean;
  }): Promise<{ items: UserRow[]; total: number }> {
    const conditions = options.includeDisabled
      ? []
      : [isNull(users.disabledAt)];

    if (options.role !== undefined) {
      conditions.push(eq(users.role, options.role));
    }

    if (options.search !== undefined && options.search !== '') {
      const pattern = `%${escapeLikePattern(options.search)}%`;
      conditions.push(
        sql`(${users.email} ilike ${pattern} or ${users.name} ilike ${pattern})`,
      );
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;
    const offset = (options.page - 1) * options.perPage;
    const [items, counted] = await Promise.all([
      this.db
        .select()
        .from(users)
        .where(where)
        .orderBy(desc(users.createdAt))
        .limit(options.perPage)
        .offset(offset),
      this.db.select({ total: count() }).from(users).where(where),
    ]);
    const total = Number(counted[0]?.total ?? 0);

    return { items, total };
  }

  async setRole(id: string, role: UserRow['role']): Promise<UserRow> {
    const [updated] = await this.db
      .update(users)
      .set({ role, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();

    if (!updated) {
      throw ApiException.notFound(`No account with the id ${id}`);
    }

    return updated;
  }

  async disable(id: string): Promise<UserRow> {
    const [updated] = await this.db
      .update(users)
      .set({ disabledAt: new Date(), updatedAt: new Date() })
      .where(and(eq(users.id, id), isNull(users.disabledAt)))
      .returning();

    if (!updated) {
      const existing = await this.findById(id);

      if (!existing) {
        throw ApiException.notFound(`No account with the id ${id}`);
      }

      return existing;
    }

    return updated;
  }

  async remove(id: string): Promise<void> {
    const deleted = await this.db
      .delete(users)
      .where(eq(users.id, id))
      .returning({ id: users.id });

    if (deleted.length === 0) {
      throw ApiException.notFound(`No account with the id ${id}`);
    }
  }

  async enable(id: string): Promise<UserRow> {
    const [updated] = await this.db
      .update(users)
      .set({ disabledAt: null, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();

    if (!updated) {
      throw ApiException.notFound(`No account with the id ${id}`);
    }

    return updated;
  }

  async storeEmailVerificationToken(values: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void> {
    await this.db.insert(emailVerificationTokens).values(values);
  }

  async consumeEmailVerificationToken(
    tokenHash: string,
    now: Date,
  ): Promise<{ id: string; userId: string } | undefined> {
    const [consumed] = await this.db
      .update(emailVerificationTokens)
      .set({ usedAt: now })
      .where(
        and(
          eq(emailVerificationTokens.tokenHash, tokenHash),
          isNull(emailVerificationTokens.usedAt),
          gt(emailVerificationTokens.expiresAt, now),
        ),
      )
      .returning({
        id: emailVerificationTokens.id,
        userId: emailVerificationTokens.userId,
      });

    return consumed;
  }

  async markEmailVerified(id: string): Promise<UserRow> {
    const [updated] = await this.db
      .update(users)
      .set({ emailVerifiedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(users.id, id), isNull(users.emailVerifiedAt)))
      .returning();

    if (updated) {
      return updated;
    }

    const existing = await this.findById(id);

    if (!existing) {
      throw ApiException.notFound(`No account with the id ${id}`);
    }

    return existing;
  }

  async storePasswordResetToken(values: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void> {
    await this.db.insert(passwordResetTokens).values(values);
  }

  async consumePasswordResetToken(
    tokenHash: string,
    now: Date,
  ): Promise<{ id: string; userId: string } | undefined> {
    const [consumed] = await this.db
      .update(passwordResetTokens)
      .set({ usedAt: now })
      .where(
        and(
          eq(passwordResetTokens.tokenHash, tokenHash),
          isNull(passwordResetTokens.usedAt),
          gt(passwordResetTokens.expiresAt, now),
        ),
      )
      .returning({
        id: passwordResetTokens.id,
        userId: passwordResetTokens.userId,
      });

    return consumed;
  }

  async setPasswordHash(id: string, passwordHash: string): Promise<void> {
    const [updated] = await this.db
      .update(users)
      .set({ passwordHash, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning({ id: users.id });

    if (!updated) {
      throw ApiException.notFound(`No account with the id ${id}`);
    }
  }

  /**
   * The single account a password reset email may go to: it exists, is not
   * disabled, and actually has a password to reset. Everything else, including
   * a typo or a Google only account, is indistinguishable from the outside.
   */
  async findEligibleForPasswordReset(
    email: string,
  ): Promise<Pick<UserRow, 'id' | 'email'> | null> {
    const user = await this.findByEmail(email);

    if (!user || user.disabledAt !== null || user.passwordHash === null) {
      return null;
    }

    return { id: user.id, email: user.email };
  }

  async linkGoogleId(id: string, googleId: string): Promise<UserRow> {
    const [updated] = await this.db
      .update(users)
      .set({ googleId, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();

    if (!updated) {
      throw new Error(`user ${id} disappeared while linking a Google account`);
    }

    return updated;
  }
}
