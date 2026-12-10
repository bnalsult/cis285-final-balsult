# Feature plan: Expense Tags (F4)

## 1. Existing system (Part A)

### Architecture

[The architecture diagram](../../design/final/architecture.puml) shows a Next.js application whose pages and React components call tRPC through the client in `src/trpc/client.tsx`. Requests reach the handler at [src/app/api/trpc/[trpc]/route.ts](../../src/app/api/trpc/[trpc]/route.ts), are dispatched by the routers in `src/trpc/routers/`, and use shared validation and domain functions in `src/lib/`. The domain layer accesses PostgreSQL through Prisma, configured in [src/lib/prisma.ts](../../src/lib/prisma.ts) with the PostgreSQL adapter and models in [prisma/schema.prisma](../../prisma/schema.prisma).

### Data model

[The data-model diagram](../../design/final/data-model.puml) documents the existing relational model: a `Group` owns its `Participant`, `Expense`, and `Activity` records; an expense has a payer, paid-for participants through `ExpensePaidFor`, and optional category, documents, and recurring-expense link. Split mode, recurrence rule, and activity type are represented as enums. The current diagram and schema do not contain expense tags; F4 will add a PostgreSQL string-array field directly to `Expense`, avoiding a tag catalog and join table.

### Request trace: add an expense

The create page [src/app/groups/[groupId]/expenses/create/page.tsx](../../src/app/groups/[groupId]/expenses/create/page.tsx) renders [src/app/groups/[groupId]/expenses/create-expense-form.tsx](../../src/app/groups/[groupId]/expenses/create-expense-form.tsx), which loads the group and categories and supplies the create mutation callback. The shared [src/app/groups/[groupId]/expenses/expense-form.tsx](../../src/app/groups/[groupId]/expenses/expense-form.tsx) uses React Hook Form and the Zod `expenseFormSchema` from [src/lib/schemas.ts](../../src/lib/schemas.ts), then submits parsed `ExpenseFormValues`.

The callback invokes `trpc.groups.expenses.create` through [src/trpc/client.tsx](../../src/trpc/client.tsx). The request enters [src/app/api/trpc/[trpc]/route.ts](../../src/app/api/trpc/[trpc]/route.ts), dispatches through [src/trpc/routers/groups/index.ts](../../src/trpc/routers/groups/index.ts) and [src/trpc/routers/groups/expenses/index.ts](../../src/trpc/routers/groups/expenses/index.ts), and is validated by [src/trpc/routers/groups/expenses/create.procedure.ts](../../src/trpc/routers/groups/expenses/create.procedure.ts). The procedure calls `createExpense()` in [src/lib/api.ts](../../src/lib/api.ts), which checks the group and participants, logs activity, and writes the expense and related split/document/recurrence data through Prisma to PostgreSQL.

Editing follows [src/app/groups/[groupId]/expenses/edit-expense-form.tsx](../../src/app/groups/[groupId]/expenses/edit-expense-form.tsx) and `updateGroupExpenseProcedure` in [src/trpc/routers/groups/expenses/update.procedure.ts](../../src/trpc/routers/groups/expenses/update.procedure.ts), which calls `updateExpense()` in `src/lib/api.ts`. Deleting uses the same edit form's delete mutation and [src/trpc/routers/groups/expenses/delete.procedure.ts](../../src/trpc/routers/groups/expenses/delete.procedure.ts) to call `deleteExpense()`; with tags stored on the expense row, normal expense deletion removes them without separate cleanup.

## 2. Existing code I will change

- [prisma/schema.prisma](../../prisma/schema.prisma) — add `tags String[] @default([])` to `Expense`; a new timestamped migration ending in `add_expense_tags` will be generated without changing existing migrations.
- [prisma/migrations/20261210045506_add_expense_tags/migration.sql](../../prisma/migrations/20261210045506_add_expense_tags/migration.sql) — create the new PostgreSQL column for expense tags.
- [src/lib/expense-tags.ts](../../src/lib/expense-tags.ts) — define shared limits and Zod normalization/deduplication for tag lists.
- [src/lib/schemas.ts](../../src/lib/schemas.ts) — define the tag list constraints and canonicalization in `expenseFormSchema`, which supplies both form and procedure input types.
- [src/components/expense-tags-input.tsx](../../src/components/expense-tags-input.tsx) — add a reusable chip-style control for entering, removing, and displaying selected tags.
- [src/app/groups/[groupId]/expenses/expense-form.tsx](../../src/app/groups/[groupId]/expenses/expense-form.tsx) — render the tag control and initialize it from the existing expense or an empty list.
- [src/app/groups/[groupId]/expenses/expense-list.tsx](../../src/app/groups/[groupId]/expenses/expense-list.tsx) — add a one-tag filter input and pass its debounced value into the paginated list query.
- [src/app/groups/[groupId]/expenses/expense-card.tsx](../../src/app/groups/[groupId]/expenses/expense-card.tsx) — display each expense's tags as compact labels.
- [src/trpc/routers/groups/expenses/list.procedure.ts](../../src/trpc/routers/groups/expenses/list.procedure.ts) — validate an optional, bounded tag filter and forward it with the current search and pagination inputs.
- [src/lib/api.ts](../../src/lib/api.ts) — persist tags in create/update, return them in list/get reads, and filter list results using the selected tag.
- [messages/en-US.json](../../messages/en-US.json) — add the English labels, helper text, filter placeholder, and validation copy for tag input.
- [src/lib/expense-tags.test.ts](../../src/lib/expense-tags.test.ts) — cover tag trimming, case normalization, empty/overlong input, duplicate removal, and the maximum tag count.
- [src/lib/api.test.ts](../../src/lib/api.test.ts) — cover tag persistence and the Prisma list condition for a single tag while retaining text search.
- [src/components/expense-tags-input.test.tsx](../../src/components/expense-tags-input.test.tsx) — cover adding/removing a tag and preventing duplicate or over-limit submissions in the control.
- [src/app/groups/[groupId]/expenses/expense-card.test.tsx](../../src/app/groups/[groupId]/expenses/expense-card.test.tsx) — cover tag labels on tagged and untagged expense cards.
- [package.json](../../package.json) — add the `seed:demo` command.
- [src/scripts/seed-demo.ts](../../src/scripts/seed-demo.ts) — upsert the `final-demo` group, three participants, and sample expenses tagged `trip` and `work`.

The create, update, and delete expense procedures already use `expenseFormSchema` or call the corresponding domain function, so the create/update input contracts gain tags through the shared schema; deletion needs no tag-specific procedure change.

The exact procedures involved are [create.procedure.ts](../../src/trpc/routers/groups/expenses/create.procedure.ts), [update.procedure.ts](../../src/trpc/routers/groups/expenses/update.procedure.ts), [get.procedure.ts](../../src/trpc/routers/groups/expenses/get.procedure.ts), [list.procedure.ts](../../src/trpc/routers/groups/expenses/list.procedure.ts), and [delete.procedure.ts](../../src/trpc/routers/groups/expenses/delete.procedure.ts): create/update already validate the shared expense schema, get returns the expense fetched by `getExpense()`, list will gain the tag filter, and delete continues removing the whole expense row.

## 3. Requirements

### FR-01: Add and edit expense tags

**Given** a user opens an expense create or edit form, **When** they add or remove tags and save, **Then** the saved expense contains the selected tags and editing the expense reloads that same selection.

### FR-02: Validate and normalize tags

**Given** tag names are submitted from the form or a direct tRPC call, **When** the shared Zod schema parses the expense, **Then** names are trimmed and lowercased, empty names and names over 30 characters are rejected, duplicates are removed case-insensitively, and no more than 10 tags are accepted.

### FR-03: Display tags on expense cards

**Given** an expense has one or more tags, **When** its card appears in the group expense list, **Then** each tag is displayed as a compact label; a tagless expense displays no tag labels.

### FR-04: Filter the expense list by one tag

**Given** the expense list contains expenses with different tags, **When** the user enters one tag in the tag filter, **Then** only expenses in the current group containing that tag are returned, with existing text search, ordering, and pagination continuing to apply.

### NFR-01: Preserve existing behavior

Expense create, edit, delete, split, recurrence, documents, group, balance, and export behavior must continue to work; `npm test` and `npm run check-types` must pass.

### Out of scope

F4 will not add multi-tag boolean AND/OR filtering, a tag catalog or management page, color pickers, cross-group tag sharing, bulk editing, or tag-based budgets/analytics. It will not change export formats, translations beyond `messages/en-US.json`, `.devcontainer/`, or any existing directory under `prisma/migrations/`.

## 4. Design

### Database

Add `tags String[] @default([])` to `Expense` in [prisma/schema.prisma](../../prisma/schema.prisma). PostgreSQL stores the list on the expense row, while application validation limits each normalized tag to 30 characters and each expense to 10 tags. Generate a new migration with `npx prisma migrate dev --name add_expense_tags`; Prisma will place it in a timestamped `prisma/migrations/` directory. Existing migrations remain untouched. Because tags are part of the expense row, create and update store them with the expense, recurring expense frames inherit the array as they are materialized, and deleting an expense removes its tags with that row.

### API

The existing create and update procedures in `src/trpc/routers/groups/expenses/` accept `expenseFormValues: expenseFormSchema`; add `tags` there so the same constraints run in the browser resolver and on the server. Normalize each value with trim/lowercase, reject empty values and names over 30 characters, cap the input at 10, and remove case-insensitive duplicates. `createExpense()` and `updateExpense()` in `src/lib/api.ts` write the parsed `tags` array. The list procedure adds `tag: z.string().trim().toLowerCase().min(1).max(30).optional()` to its input and forwards it to `getGroupExpenses()`. Prisma filters one selected tag with the list condition `tags: { has: tag }`, combined with the existing group and optional title/notes search conditions. The get-by-ID query returns the array as part of the expense record.

### UI

The shared `ExpenseForm` adds an “Tags” chip editor after the title/category fields, initialized from the existing expense for edits and empty for new expenses. Users type one value and add it as a chip; each chip has a remove action and the field reports the 10-tag limit. The expense list keeps its current search field and adds a separate single-tag text filter; both values are passed to the existing infinite query. Expense cards show compact labels beneath the title. Add English copy in `messages/en-US.json` for the label, placeholder, helper/limit feedback, remove action, and filter.

```text
[ Expense title ]              [ Category ]
[ Tags: [food ×] [trip ×]  Add a tag… ]
[ Expense date ]                [ Amount ]
[ Existing search… ] [ Filter by one tag… ]
Expense card: title   [food] [trip]
```

### Demo seed

`npm run seed:demo` runs [src/scripts/seed-demo.ts](../../src/scripts/seed-demo.ts) and idempotently upserts the `final-demo` group, three fixed-ID participants, and three sample expenses, including the normalized `trip` and `work` tags.

### Sequence diagram

[The F4 sequence diagram](../../design/final/sequence.puml) shows tag entry and create/update from the React form through the tRPC client and procedures to `src/lib/api.ts` and Prisma. It also shows the expense-list UI sending one tag and its text search to the list procedure, with Prisma applying the one-tag `has` filter and returning the paginated results.

## 5. Test results

| Requirement | Test | Pass/fail |
|---|---|---|
| FR-01 Add/edit tags | `src/components/expense-tags-input.test.tsx`; create/update persistence tests in `src/lib/api.test.ts` | Pass |
| FR-02 Validate/normalize | `src/lib/expense-tags.test.ts` (5 cases) | Pass |
| FR-03 Display tags | `src/app/groups/[groupId]/expenses/expense-card.test.tsx` (tagged and untagged cards) | Pass |
| FR-04 Filter one tag | Tag plus text-search Prisma condition test in `src/lib/api.test.ts` | Pass |
| NFR-01 Existing behavior and types | `npm test` (48 suites, 536 tests); `npm run check-types` | Pass |
| Migration and demo seed | `npx prisma migrate status`; ran `npm run seed:demo` twice and verified 3 participants, 3 expenses, and `trip`/`work` tags | Pass |
