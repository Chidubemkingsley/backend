import { plainToInstance } from 'class-transformer';
import { IsOptional, validate } from 'class-validator';
import { IsFutureDateString } from './is-future-date-string.decorator';

class TestDto {
  @IsOptional()
  @IsFutureDateString()
  expiresAt?: string;
}

function build(expiresAt?: unknown) {
  return plainToInstance(TestDto, { expiresAt });
}

async function isValid(expiresAt?: unknown) {
  return (await validate(build(expiresAt))).length === 0;
}

async function errorMessage(expiresAt: unknown) {
  const errors = await validate(build(expiresAt));
  return errors[0]?.constraints?.isFutureDateString ?? null;
}

describe('IsFutureDateString', () => {
  it('accepts a date one hour from now', async () => {
    const soon = new Date(Date.now() + 60 * 60 * 1_000).toISOString();
    expect(await isValid(soon)).toBe(true);
  });

  it('accepts a date exactly 364 days from now', async () => {
    const d = new Date(Date.now() + 364 * 24 * 60 * 60 * 1_000).toISOString();
    expect(await isValid(d)).toBe(true);
  });

  it('accepts a missing expiresAt (optional field)', async () => {
    expect(await isValid(undefined)).toBe(true);
  });

  it('rejects a date in the past', async () => {
    const past = new Date(Date.now() - 1_000).toISOString();
    expect(await isValid(past)).toBe(false);
  });

  it('rejects a date more than one year from now', async () => {
    const farFuture = new Date(
      Date.now() + 366 * 24 * 60 * 60 * 1_000,
    ).toISOString();
    expect(await isValid(farFuture)).toBe(false);
  });

  it('rejects a non-date string', async () => {
    expect(await isValid('next week')).toBe(false);
  });

  it('rejects a number', async () => {
    expect(await isValid(1_900_000_000)).toBe(false);
  });

  it('provides a descriptive default message', async () => {
    const past = new Date(Date.now() - 1_000).toISOString();
    expect(await errorMessage(past)).toContain('future date');
    expect(await errorMessage(past)).toContain('one year');
  });
});
