export const TTL_PATTERN = /^\d+[smhd]$/;

const SECONDS_PER_UNIT: Record<string, number> = {
  s: 1,
  m: 60,
  h: 3600,
  d: 86_400,
};

/**
 * Turns a duration such as `15m` into seconds. Kept here so the environment
 * validation and the JWT module agree on the accepted format, and so
 * `expiresIn` is a number rather than a string the type system cannot check.
 */
export function parseTtlSeconds(ttl: string): number {
  if (!TTL_PATTERN.test(ttl)) {
    throw new Error(
      `Invalid duration "${ttl}", expected something like 15m, 2h or 7d`,
    );
  }

  const unit = ttl.slice(-1);
  const seconds = SECONDS_PER_UNIT[unit];

  if (seconds === undefined) {
    throw new Error(`Invalid duration unit "${unit}"`);
  }

  return Number.parseInt(ttl.slice(0, -1), 10) * seconds;
}
