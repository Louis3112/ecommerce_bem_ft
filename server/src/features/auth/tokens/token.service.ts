import { createHash, randomBytes } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { and, eq, isNull } from 'drizzle-orm';
import type { Database } from '@/platform/database/database.tokens.js';
import { DATABASE } from '@/platform/database/database.tokens.js';
import { refreshTokens } from '@/platform/database/schema/refresh-tokens.js';
import type { UserRow } from '@/platform/database/schema/users.js';
import type { AuthTokensDto } from '../dto/auth.dto.js';

const MILLISECONDS_PER_DAY = 86_400_000;

/**
 * Issues and stores sessions. Only the SHA-256 hash of a refresh token is
 * persisted, so a database leak does not produce usable tokens.
 */
@Injectable()
export class TokenService {
  constructor(
    private readonly jwt: JwtService,
    @Inject(DATABASE) private readonly db: Database,
    private readonly config: ConfigService,
  ) {}

  async issue(user: UserRow): Promise<AuthTokensDto> {
    const accessToken = await this.jwt.signAsync({ sub: user.id });
    const refreshToken = randomBytes(32).toString('base64url');

    await this.db.insert(refreshTokens).values({
      userId: user.id,
      tokenHash: TokenService.hash(refreshToken),
      expiresAt: this.refreshExpiry(),
    });

    return { accessToken, refreshToken, tokenType: 'Bearer' };
  }

  async rotate(storedId: string, user: UserRow): Promise<AuthTokensDto> {
    const accessToken = await this.jwt.signAsync({ sub: user.id });
    const refreshToken = randomBytes(32).toString('base64url');

    await this.db.transaction(async (tx) => {
      await tx
        .update(refreshTokens)
        .set({ revokedAt: new Date() })
        .where(eq(refreshTokens.id, storedId));

      await tx.insert(refreshTokens).values({
        userId: user.id,
        tokenHash: TokenService.hash(refreshToken),
        expiresAt: this.refreshExpiry(),
      });
    });

    return { accessToken, refreshToken, tokenType: 'Bearer' };
  }

  findByRawToken(rawToken: string) {
    return this.db.query.refreshTokens.findFirst({
      where: eq(refreshTokens.tokenHash, TokenService.hash(rawToken)),
    });
  }

  async revoke(id: string): Promise<void> {
    await this.db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokens.id, id));
  }

  async revokeAllForUser(userId: string): Promise<void> {
    await this.db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(
        and(eq(refreshTokens.userId, userId), isNull(refreshTokens.revokedAt)),
      );
  }

  private refreshExpiry(): Date {
    const days = this.config.getOrThrow<number>('JWT_REFRESH_TTL_DAYS');

    return new Date(Date.now() + days * MILLISECONDS_PER_DAY);
  }

  private static hash(rawToken: string): string {
    return createHash('sha256').update(rawToken).digest('hex');
  }
}
