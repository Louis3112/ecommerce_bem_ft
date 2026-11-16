import { describe, expect, it } from 'vitest';
import { generatePickupCode, withUniquePickupCode } from './orders.service.js';

const duplicate = () =>
  new Error('duplicate key value violates unique constraint', {
    cause: { code: '23505' },
  });

describe('generatePickupCode', () => {
  it('mints six characters from the no-vowel alphabet', () => {
    for (let run = 0; run < 200; run += 1) {
      expect(generatePickupCode()).toMatch(
        /^[BCDFGHJKMPQRSTVWXYZ23456789]{6}$/,
      );
    }
  });
});

describe('withUniquePickupCode', () => {
  it('mints a new code and retries while the write is rejected as taken', async () => {
    const codes: string[] = [];

    const result = await withUniquePickupCode(
      async (code) => {
        codes.push(code);

        if (codes.length < 3) {
          throw duplicate();
        }

        return `taken by ${code}`;
      },
      () => `code${codes.length}`,
    );

    expect(result).toBe('taken by code2');
    expect(codes).toEqual(['code0', 'code1', 'code2']);
  });

  it('gives up after five codes and rethrows the violation', async () => {
    const codes: string[] = [];

    await expect(
      withUniquePickupCode(
        async (code) => {
          codes.push(code);
          throw duplicate();
        },
        () => `code${codes.length}`,
      ),
    ).rejects.toThrow('duplicate key value violates unique constraint');

    expect(codes).toHaveLength(5);
  });

  it('does not retry an error that is not a duplicate', async () => {
    let attempts = 0;

    await expect(
      withUniquePickupCode(async () => {
        attempts += 1;
        throw new Error('connection reset');
      }),
    ).rejects.toThrow('connection reset');

    expect(attempts).toBe(1);
  });
});
