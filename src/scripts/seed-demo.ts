import 'dotenv/config'
import { Client } from 'pg'

const groupId = 'final-demo'
const participants = [
  { id: 'final-demo-p1', name: 'Alex' },
  { id: 'final-demo-p2', name: 'Blair' },
  { id: 'final-demo-p3', name: 'Casey' },
]

const expenses = [
  {
    id: 'final-demo-trip-taxi',
    title: 'Airport taxi',
    expenseDate: '2026-12-01',
    amount: 4200,
    categoryId: 35,
    paidById: participants[0].id,
    tags: ['trip'],
  },
  {
    id: 'final-demo-work-lunch',
    title: 'Team lunch',
    expenseDate: '2026-12-02',
    amount: 5800,
    categoryId: 8,
    paidById: participants[1].id,
    tags: ['work'],
  },
  {
    id: 'final-demo-shared-dinner',
    title: 'Shared dinner',
    expenseDate: '2026-12-03',
    amount: 8900,
    categoryId: 8,
    paidById: participants[2].id,
    tags: [],
  },
]

async function main() {
  const connectionString =
    process.env.POSTGRES_URL_NON_POOLING ?? process.env.POSTGRES_PRISMA_URL
  if (!connectionString) {
    throw new Error(
      'Set POSTGRES_URL_NON_POOLING or POSTGRES_PRISMA_URL before seeding.',
    )
  }

  const client = new Client({ connectionString })
  await client.connect()

  try {
    await client.query('BEGIN')
    await client.query(
      `INSERT INTO "Group" ("id", "name", "currency", "currencyCode")
       VALUES ($1, $2, '$', 'USD')
       ON CONFLICT ("id") DO UPDATE
       SET "name" = EXCLUDED."name", "currency" = EXCLUDED."currency",
           "currencyCode" = EXCLUDED."currencyCode"`,
      [groupId, 'Final Project Demo'],
    )

    for (const participant of participants) {
      await client.query(
        `INSERT INTO "Participant" ("id", "name", "groupId")
         VALUES ($1, $2, $3)
         ON CONFLICT ("id") DO UPDATE
         SET "name" = EXCLUDED."name", "groupId" = EXCLUDED."groupId"`,
        [participant.id, participant.name, groupId],
      )
    }

    for (const expense of expenses) {
      await client.query(
        `INSERT INTO "Expense" (
           "id", "groupId", "expenseDate", "title", "categoryId", "amount",
           "paidById", "isReimbursement", "splitMode", "recurrenceRule", "tags"
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, false, 'EVENLY', 'NONE', $8)
         ON CONFLICT ("id") DO UPDATE
         SET "groupId" = EXCLUDED."groupId",
             "expenseDate" = EXCLUDED."expenseDate",
             "title" = EXCLUDED."title",
             "categoryId" = EXCLUDED."categoryId",
             "amount" = EXCLUDED."amount",
             "paidById" = EXCLUDED."paidById",
             "isReimbursement" = EXCLUDED."isReimbursement",
             "splitMode" = EXCLUDED."splitMode",
             "recurrenceRule" = EXCLUDED."recurrenceRule",
             "tags" = EXCLUDED."tags"`,
        [
          expense.id,
          groupId,
          expense.expenseDate,
          expense.title,
          expense.categoryId,
          expense.amount,
          expense.paidById,
          expense.tags,
        ],
      )

      await client.query(
        `DELETE FROM "ExpensePaidFor" WHERE "expenseId" = $1`,
        [expense.id],
      )
      await client.query(
        `INSERT INTO "ExpensePaidFor" ("expenseId", "participantId", "shares")
         VALUES ${participants
           .map((_, index) => `($1, $${index + 2}, 1)`)
           .join(', ')}`,
        [expense.id, ...participants.map(({ id }) => id)],
      )
    }

    await client.query('COMMIT')
    console.log(
      `Seeded demo group ${groupId} with ${participants.length} participants.`,
    )
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    await client.end()
  }
}

main().catch((error: unknown) => {
  console.error('Failed to seed demo group:', error)
  process.exitCode = 1
})
