import { OptionalJwtAuthGuard } from './optional-jwt-auth.guard';

describe('OptionalJwtAuthGuard.handleRequest', () => {
  let guard: OptionalJwtAuthGuard;

  beforeEach(() => {
    guard = new OptionalJwtAuthGuard();
  });

  it('returns the user when authentication succeeds', () => {
    const user = { id: 1, email: 'a@example.com' };
    expect(guard.handleRequest(null, user)).toBe(user);
  });

  it('returns null when no token is present (user is undefined)', () => {
    expect(guard.handleRequest(null, undefined)).toBeNull();
  });

  it('returns null for a malformed token (err is set, user is false)', () => {
    const err = new Error('invalid signature');
    expect(guard.handleRequest(err, false as unknown as never)).toBeNull();
  });

  it('returns null for an expired token (err is a JsonWebTokenError)', () => {
    const err = new Error('jwt expired');
    expect(guard.handleRequest(err, null)).toBeNull();
  });

  it('does not throw for any token failure', () => {
    const err = new Error('malformed');
    expect(() => guard.handleRequest(err, undefined)).not.toThrow();
  });
});
