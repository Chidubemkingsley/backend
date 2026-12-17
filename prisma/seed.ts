/**
 * prisma/seed.ts — local development seed
 *
 * Creates a demo user, organiser, published event and two ticket types so new
 * contributors have a populated DB immediately after running
 * `npx prisma migrate dev`.
 *
 * Run manually:   npm run db:seed
 * Auto-seeded:    npx prisma migrate reset (calls seed automatically)
 *
 * Idempotent: each resource is upserted on its natural unique key, so
 * running the script more than once is safe.
 *
 * Sequence reset (#786): after seeding, all PostgreSQL sequences owned by a
 * table column are advanced to at least the maximum value already present in
 * that column.  The current schema uses UUID PKs exclusively (no sequences),
 * so this is a no-op today — but it makes the seed safe for future tables
 * that add integer PKs with @default(autoincrement()).
 */

import {
  PrismaClient,
  EventStatus,
  Industry,
  UserRole,
  OrgMemberRole,
} from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  // ── 1. Demo attendee user ────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash('Password123!', 10);

  const attendee = await prisma.user.upsert({
    where: { email: 'alice@example.com' },
    update: {},
    create: {
      email: 'alice@example.com',
      passwordHash,
      name: 'Alice Demo',
      role: UserRole.ATTENDEE,
    },
  });

  // ── 2. Demo organiser user ───────────────────────────────────────────────
  const organiser = await prisma.user.upsert({
    where: { email: 'organiser@example.com' },
    update: {},
    create: {
      email: 'organiser@example.com',
      passwordHash,
      name: 'Bob Organiser',
      role: UserRole.ORGANIZER,
    },
  });

  // ── 3. Organisation ──────────────────────────────────────────────────────
  const org = await prisma.organization.upsert({
    where: { slug: 'stellar-events-demo' },
    update: {},
    create: {
      name: 'Stellar Events Demo',
      slug: 'stellar-events-demo',
      industry: Industry.CONCERTS,
      // Placeholder Stellar G-address — replace with a real testnet key if
      // you need to exercise on-chain flows locally.
      stellarAccount: 'GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN',
    },
  });

  // ── 4. Org membership ────────────────────────────────────────────────────
  await prisma.organizationMember.upsert({
    where: {
      organizationId_userId: {
        organizationId: org.id,
        userId: organiser.id,
      },
    },
    update: {},
    create: {
      organizationId: org.id,
      userId: organiser.id,
      role: OrgMemberRole.OWNER,
    },
  });

  // ── 5. Draft event ───────────────────────────────────────────────────────
  // Events have no natural unique key exposed by Prisma, so we look up by
  // the org + name pair to keep the seed idempotent.
  let event = await prisma.event.findFirst({
    where: { organizationId: org.id, name: 'StellarFest 2027' },
  });

  if (!event) {
    event = await prisma.event.create({
      data: {
        organizationId: org.id,
        name: 'StellarFest 2027',
        slug: 'stellarfest-2027-03-15-demo',
        description: 'A demo concert powered by StellarTickets.',
        imageUrl: null,
        category: Industry.CONCERTS,
        status: EventStatus.PUBLISHED,
        venue: 'The Stellar Arena, Cape Town',
        timezone: 'Africa/Johannesburg',
        startsAt: new Date('2027-03-15T19:00:00Z'),
        endsAt: new Date('2027-03-15T23:00:00Z'),
      },
    });
  } else if (event.status !== EventStatus.PUBLISHED) {
    event = await prisma.event.update({
      where: { id: event.id },
      data: { status: EventStatus.PUBLISHED },
    });
  }

  // ── 6. Ticket types ──────────────────────────────────────────────────────
  await prisma.ticketType.upsert({
    where: { eventId_name: { eventId: event.id, name: 'General Admission' } },
    update: {},
    create: {
      eventId: event.id,
      name: 'General Admission',
      // Price in stroops (1 XLM = 10_000_000 stroops). 10 XLM here.
      price: BigInt(100_000_000),
      quantityTotal: 500,
      saleStartsAt: new Date('2027-01-01T00:00:00Z'),
    },
  });

  await prisma.ticketType.upsert({
    where: { eventId_name: { eventId: event.id, name: 'VIP' } },
    update: {},
    create: {
      eventId: event.id,
      name: 'VIP',
      // 50 XLM
      price: BigInt(500_000_000),
      quantityTotal: 50,
      saleStartsAt: new Date('2027-01-01T00:00:00Z'),
    },
  });

  // ── 7. Reset PostgreSQL sequences (#786) ────────────────────────────────
  // After upserting rows with explicit IDs, any sequence owned by a table
  // column must be advanced to at least the current maximum so the next
  // INSERT does not collide.  The query finds every sequence that is "owned"
  // by a column (i.e. created by SERIAL / BIGSERIAL / @default(autoincrement()))
  // and calls setval() to bring it up to the column's current max.
  //
  // With the present UUID-only schema this returns zero rows and is a no-op.
  // It becomes load-bearing the moment any migration adds an integer PK.
  const sequences = await prisma.$queryRaw<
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
    await prisma.$executeRawUnsafe(
      `SELECT setval('${sequence}', COALESCE((SELECT MAX(${column}) FROM ${table}), 1))`,
    );
  }

  console.log(`✅  Seed complete.
  Attendee  : alice@example.com        (password: Password123!)
  Organiser : organiser@example.com    (password: Password123!)
  Org       : ${org.name} (slug: ${org.slug})
  Event     : ${event.name} @ ${event.venue}
  Attendee id: ${attendee.id}
  Sequences reset: ${sequences.length}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });
