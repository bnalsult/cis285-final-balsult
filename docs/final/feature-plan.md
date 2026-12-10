# Feature plan: Expense tags

## 1. Existing system (Part A)

### Architecture

[The architecture diagram](../../design/final/architecture.puml) describes a Next.js application whose React pages in `src/app/` and components in `src/components/` call a tRPC React client. The client posts to [the tRPC route handler](../../src/app/api/trpc/[trpc]/route.ts), which dispatches to routers under `src/trpc/routers/`. Routers use Zod validation and shared domain code in `src/lib/`; Prisma, configured in [src/lib/prisma.ts](../../src/lib/prisma.ts), sends database operations to PostgreSQL through the adapter and generated client.

### Data model

[The data-model diagram](../../design/final/data-model.puml) shows `Group` as the owner of `Participant`, `Expense`, and `Activity` records. `Expense` belongs to a group and is paid by one participant, while `ExpensePaidFor` joins an expense to participants and stores shares. Category, documents, and a recurring-expense link are also related to expenses. The existing enums cover split mode, recurrence rule, and activity type.

### Request trace: add an expense

The route [src/app/groups/[groupId]/expenses/create/page.tsx](../../src/app/groups/[groupId]/expenses/create/page.tsx) renders [src/app/groups/[groupId]/expenses/create-expense-form.tsx](../../src/app/groups/[groupId]/expenses/create-expense-form.tsx). It fetches the group and categories, then passes `onSubmit` to the shared [src/app/groups/[groupId]/expenses/expense-form.tsx](../../src/app/groups/[groupId]/expenses/expense-form.tsx). React Hook Form validates that form with `expenseFormSchema` from [src/lib/schemas.ts](../../src/lib/schemas.ts), converts display values, and returns `ExpenseFormValues`.

`CreateExpenseForm` calls `trpc.groups.expenses.create` through [src/trpc/client.tsx](../../src/trpc/client.tsx). The request reaches [src/app/api/trpc/[trpc]/route.ts](../../src/app/api/trpc/[trpc]/route.ts), [src/trpc/routers/groups/index.ts](../../src/trpc/routers/groups/index.ts), [src/trpc/routers/groups/expenses/index.ts](../../src/trpc/routers/groups/expenses/index.ts), and [src/trpc/routers/groups/expenses/create.procedure.ts](../../src/trpc/routers/groups/expenses/create.procedure.ts). The procedure validates `groupId`, `expenseFormValues`, optional participant ID, and the optional 21-character expense ID, then calls `createExpense()` in [src/lib/api.ts](../../src/lib/api.ts).

`createExpense()` validates that the payer and paid-for participants belong to the group, logs a create activity, creates an optional recurring link, and calls Prisma. [src/lib/prisma.ts](../../src/lib/prisma.ts) uses the generated Prisma client and PostgreSQL adapter. Prisma writes the expense, nested `ExpensePaidFor` rows, and documents (plus a recurring link) to the database described by [prisma/schema.prisma](../../prisma/schema.prisma).

## 2. Existing code I will change

- [prisma/schema.prisma](../../prisma/schema.prisma) — add group-scoped tags and the expense-tag join.
- [src/lib/schemas.ts](../../src/lib/schemas.ts) — add normalized, bounded tag values to `expenseFormSchema` and its inferred types.
- [src/app/groups/[groupId]/expenses/expense-form.tsx](../../src/app/groups/[groupId]/expenses/expense-form.tsx) — add the tag control and include tags in create/edit form defaults.
- [src/app/groups/[groupId]/expenses/create-expense-form.tsx](../../src/app/groups/[groupId]/expenses/create-expense-form.tsx) — submit selected tags with the create mutation.
- [src/app/groups/[groupId]/expenses/edit-expense-form.tsx](../../src/app/groups/[groupId]/expenses/edit-expense-form.tsx) — load selected tags and submit replacements for an edit.
- [src/trpc/routers/groups/expenses/create.procedure.ts](../../src/trpc/routers/groups/expenses/create.procedure.ts) — accept and validate tags in the create input.
- [src/trpc/routers/groups/expenses/update.procedure.ts](../../src/trpc/routers/groups/expenses/update.procedure.ts) — accept and validate tags in the update input.
- [src/trpc/routers/groups/expenses/get.procedure.ts](../../src/trpc/routers/groups/expenses/get.procedure.ts) — return expense tag relations for the edit form.
- [src/trpc/routers/groups/expenses/list.procedure.ts](../../src/trpc/routers/groups/expenses/list.procedure.ts) — accept an optional tag filter with existing pagination.
- [src/lib/api.ts](../../src/lib/api.ts) — upsert group tags, create/remove joins, include tags in reads, and apply tag filtering.
- [src/app/groups/[groupId]/expenses/expense-list.tsx](../../src/app/groups/[groupId]/expenses/expense-list.tsx) — add the tag filter without removing text search.
- [src/app/groups/[groupId]/expenses/expense-card.tsx](../../src/app/groups/[groupId]/expenses/expense-card.tsx) — render compact tag labels.
- [src/lib/schemas.test.ts](../../src/lib/schemas.test.ts) — test tag limits, trimming, and duplicate normalization.
- [src/lib/api.test.ts](../../src/lib/api.test.ts) — test tag persistence and expense/tag filtering boundaries.
- [messages/en-US.json](../../messages/en-US.json) — add English tag labels and validation text.

## 3. Requirements

### FR-01: Assign tags to an expense

**Given** a create or edit expense form is open, **When** the user selects or enters up to 10 tags and saves, **Then** the expense is saved with those tags and the selected tags appear when it is opened for editing.

### FR-02: Validate and normalize tags

**Given** the user provides tag input, **When** the form is submitted, **Then** names are trimmed, empty names are rejected, names over 30 characters are rejected, and case-insensitive duplicates are removed.

### FR-03: Display tags

**Given** an expense has tags, **When** it appears in the expense list or edit form, **Then** the tags are shown as compact labels; an expense with no tags shows no tag labels.

### FR-04: Filter by tag

**Given** the expense list has a tag filter and tagged expenses, **When** the user chooses a tag, **Then** the list returns only expenses in that group that contain the chosen tag while preserving pagination and text search.

### NFR-01: Quality and compatibility

Existing create, edit, delete, split, recurrence, document, balance, and export behavior must remain functional, and the feature must pass relevant Jest tests, `npm run check-types`, `npm run lint`, and formatting checks.

### Out of scope

This feature will not provide tag administration pages, tag colors or icons, cross-group tags, budgets or analytics by tag, bulk tag edits, export changes, or translated tag text beyond the English source.

## 4. Design

### Database

Add group-scoped `Tag` and join `ExpenseTag` models to [prisma/schema.prisma](../../prisma/schema.prisma):

- `Tag`: `id String @id`, `name String`, `groupId String`, and relations to `Group` and `ExpenseTag`.
- `ExpenseTag`: `expenseId String`, `tagId String`, relations to `Expense` and `Tag`, and `@@id([expenseId, tagId])`.
- `Expense.tags` and `Group.tags` provide the two sides of the relationships.
- Store normalized lowercase tag names and use `@@unique([groupId, name])` to prevent case-insensitive duplicates within a group.

The migration name is `20261210043413_add_expense_tags`.

### API

Add `tags: z.array(z.string().trim().toLowerCase().min(1).max(30)).max(10).default([])` to the expense form Zod object, so create and update both receive the field. The outer procedure inputs remain validated by [src/trpc/routers/groups/expenses/create.procedure.ts](../../src/trpc/routers/groups/expenses/create.procedure.ts) and [src/trpc/routers/groups/expenses/update.procedure.ts](../../src/trpc/routers/groups/expenses/update.procedure.ts). Create calls `createExpense()`; update calls `updateExpense()` and replaces `ExpenseTag` rows. `getExpense()` includes `tags: { include: { tag: true } }`, and `listGroupExpenses()` includes the join only as needed for display/filtering. [src/trpc/routers/groups/expenses/list.procedure.ts](../../src/trpc/routers/groups/expenses/list.procedure.ts) adds `tag: z.string().trim().toLowerCase().min(1).max(30).optional()`.

### UI

The create and edit pages reuse [src/app/groups/[groupId]/expenses/expense-form.tsx](../../src/app/groups/[groupId]/expenses/expense-form.tsx). Below title/category, add a compact multi-select/text control that suggests existing group tags, permits one new tag at a time, prevents duplicates, and shows 10-tags maximum feedback. [src/app/groups/[groupId]/expenses/expense-card.tsx](../../src/app/groups/[groupId]/expenses/expense-card.tsx) adds small badges below the title. [src/app/groups/[groupId]/expenses/expense-list.tsx](../../src/app/groups/[groupId]/expenses/expense-list.tsx) adds a tag selector beside the existing debounced search.

```text
[ Expense title ] [ Category ]
[ Tags: food  trip  + add tag ]
[ Date ] [ Amount ]
[ Payer and split options ]
[ Save expense ]
```

### Sequence diagram

[The F4 sequence diagram](../../design/final/sequence.puml) traces create/edit from the React `ExpenseForm` through the tRPC client and HTTP route, into the expense procedure and [src/lib/api.ts](../../src/lib/api.ts), then through [src/lib/prisma.ts](../../src/lib/prisma.ts) to PostgreSQL. It shows both an expense write and the `ExpenseTag` join writes and returns the saved result to the browser.
