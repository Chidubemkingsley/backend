import { registerDecorator, ValidationOptions } from 'class-validator';

const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1_000;

/**
 * Validates that a date string is a valid ISO-8601 date that is strictly in
 * the future and no more than one year from now.
 *
 * Used on resale listing expiry fields to prevent past-dated or absurdly
 * distant listings (issue #816).
 */
export function IsFutureDateString(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isFutureDateString',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: unknown): boolean {
          if (typeof value !== 'string') return false;
          const ms = Date.parse(value);
          if (isNaN(ms)) return false;
          const now = Date.now();
          return ms > now && ms <= now + ONE_YEAR_MS;
        },
        defaultMessage(): string {
          return '$property must be a future date no more than one year from now';
        },
      },
    });
  };
}
