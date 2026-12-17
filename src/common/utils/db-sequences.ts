import { PrismaClient } from '@prisma/client';

/**
 * Advances every PostgreSQL sequence that is "owned" by a table column (i.e.
 * created by SERIAL / BIGSERIAL / `@default(autoincrement())`) to at least
 * the current maximum value in that column (#786).
 *
 * Returns the number of sequences that were processed.  With the current
 * UUID-only schema this is always 0 — the function becomes load-bearing when
 * any migration adds an integer PK.
 */
export async function resetAllSequences(
  db: Pick<PrismaClient, '$queryRaw' | '$executeRawUnsafe'>,
): Promise<number> {
  const sequences = await db.$queryRaw<
    { sequence: string; table: string; column: string }[]
  >`
    SELECT
      quote_ident(n.nspname) || '.' || quote_ident(s.relname) AS sequence,
      quote_ident(t.relname)                                   AS table,
      quote_ident(a.attname)                                   AS column
    FROM pg_class s
    JOIN pg_depend      d ON d.objid     = s.oid AND d.deptype = 'a'
    JOIN pg_class       t ON t.oid       = d.refobjid
    JOIN pg_attribute   a ON a.attrelid  = t.oid AND a.attnum = d.refobjsubid
    JOIN pg_namespace   n ON n.oid       = s.relnamespace
    WHERE s.relkind = 'S'
  `;

  for (const { sequence, table, column } of sequences) {
    await db.$executeRawUnsafe(
      `SELECT setval('${sequence}', COALESCE((SELECT MAX(${column}) FROM ${table}), 1))`,
    );
  }

  return sequences.length;
}
