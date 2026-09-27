import { describe, expect, it } from 'vitest';
import { formatBody, isBodyLogEnabled, redactBody } from './redact.js';

describe('redactBody', () => {
  it('masks sensitive keys by pattern, not exact name', () => {
    expect(
      redactBody({
        password: 'x',
        newPassword: 'x',
        refreshToken: 'x',
        access_token: 'x',
        apiKey: 'x',
        'X-Api-Key': 'x',
        webhookSecret: 'x',
        otp: 'x',
        authorization: 'x',
        email: 'buyer@example.com',
        amount: 1000,
      }),
    ).toEqual({
      password: '[REDACTED]',
      newPassword: '[REDACTED]',
      refreshToken: '[REDACTED]',
      access_token: '[REDACTED]',
      apiKey: '[REDACTED]',
      'X-Api-Key': '[REDACTED]',
      webhookSecret: '[REDACTED]',
      otp: '[REDACTED]',
      authorization: '[REDACTED]',
      email: 'buyer@example.com',
      amount: 1000,
    });
  });

  it('redacts nested objects and arrays', () => {
    expect(
      redactBody({
        user: { email: 'a@b.c', password: 'x' },
        items: [{ sku: 'A', token: 'x' }],
      }),
    ).toEqual({
      user: { email: 'a@b.c', password: '[REDACTED]' },
      items: [{ sku: 'A', token: '[REDACTED]' }],
    });
  });

  it('passes primitives through untouched', () => {
    expect(redactBody(null)).toBeNull();
    expect(redactBody('plain')).toBe('plain');
    expect(redactBody(42)).toBe(42);
  });
});

describe('formatBody', () => {
  it('truncates oversized payloads', () => {
    const big = 'x'.repeat(5000);
    const out = formatBody({ data: big });
    expect(out.length).toBeLessThan(5000);
    expect(out).toContain('[truncated]');
  });

  it('fails closed on unserializable input', () => {
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    expect(formatBody(circular)).toBe('[unloggable body]');
  });
});

describe('isBodyLogEnabled', () => {
  it('is opt-in only', () => {
    const previous = process.env.HTTP_BODY_LOG;
    delete process.env.HTTP_BODY_UNRELATED;
    process.env.HTTP_BODY_LOG = 'false';
    expect(isBodyLogEnabled()).toBe(false);
    delete process.env.HTTP_BODY_LOG;
    expect(isBodyLogEnabled()).toBe(false);
    if (previous !== undefined) {
      process.env.HTTP_BODY_LOG = previous;
    }
  });
});
