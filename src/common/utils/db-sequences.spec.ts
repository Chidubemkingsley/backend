import { resetAllSequences } from './db-sequences';

describe('resetAllSequences (#786)', () => {
  it('returns 0 and skips setval when no sequences exist', async () => {
    const db = {
      $queryRaw: jest.fn().mockResolvedValue([]),
      $executeRawUnsafe: jest.fn(),
    };

    const count = await resetAllSequences(db as never);

    expect(count).toBe(0);
    expect(db.$executeRawUnsafe).not.toHaveBeenCalled();
  });

  it('calls setval for each sequence returned by the catalog query', async () => {
    const db = {
      $queryRaw: jest.fn().mockResolvedValue([
        { sequence: 'public."orders_id_seq"', table: '"orders"', column: '"id"' },
        { sequence: 'public."items_id_seq"',  table: '"items"',  column: '"id"' },
      ]),
      $executeRawUnsafe: jest.fn().mockResolvedValue(undefined),
    };

    const count = await resetAllSequences(db as never);

    expect(count).toBe(2);
    expect(db.$executeRawUnsafe).toHaveBeenCalledTimes(2);
    expect(db.$executeRawUnsafe).toHaveBeenCalledWith(
      `SELECT setval('public."orders_id_seq"', COALESCE((SELECT MAX("id") FROM "orders"), 1))`,
    );
    expect(db.$executeRawUnsafe).toHaveBeenCalledWith(
      `SELECT setval('public."items_id_seq"', COALESCE((SELECT MAX("id") FROM "items"), 1))`,
    );
  });

  it('advances each sequence independently so a gap in one table does not affect another', async () => {
    const calls: string[] = [];
    const db = {
      $queryRaw: jest.fn().mockResolvedValue([
        { sequence: 'public."a_seq"', table: '"a"', column: '"id"' },
        { sequence: 'public."b_seq"', table: '"b"', column: '"id"' },
        { sequence: 'public."c_seq"', table: '"c"', column: '"id"' },
      ]),
      $executeRawUnsafe: jest.fn().mockImplementation((sql: string) => {
        calls.push(sql);
        return Promise.resolve(undefined);
      }),
    };

    const count = await resetAllSequences(db as never);

    expect(count).toBe(3);
    expect(calls).toHaveLength(3);
    // Every call must reference the matching sequence name, not a cross-wired one.
    expect(calls[0]).toContain('a_seq');
    expect(calls[1]).toContain('b_seq');
    expect(calls[2]).toContain('c_seq');
  });
});
