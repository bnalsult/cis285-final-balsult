# AI Interaction Log

## 2026-12-10

### Prompt 1: Generate architecture and data-model diagrams

**Prompt summary:** Inspect the repository and create PlantUML diagrams for its application architecture and current Prisma data model.

**AI-produced work:** Added `design/final/architecture.puml`, showing the browser, Next.js pages/components, tRPC client and route/routers, shared logic, Prisma setup, and PostgreSQL. Added `design/final/data-model.puml`, showing the current `Group`, `Participant`, `Expense`, split, category, document, recurring-expense, and activity models and their relationships.

**Review/fixes:** Compared the diagrams with the repository structure and `prisma/schema.prisma`. These diagrams describe the existing system; expense tags are intentionally absent from the current-state data model.

### Prompt 2: Trace add expense and plan F4

**Prompt summary:** Trace “add an expense” from the React form to the database, identify F4 (Expense Tags) files and requirements, and create `docs/final/feature-plan.md` plus `design/final/sequence.puml` using the requested outline and `UI -> tRPC -> Prisma` flow.

**AI-produced work:** The plan documents the existing request flow through `ExpenseForm`, the create tRPC procedure, `createExpense()` in `src/lib/api.ts`, and Prisma/PostgreSQL. It lists the affected schema, form, UI, API, translations, and test files; defines four functional requirements and one nonfunctional requirement; and describes the database, API, UI, and sequence design. The sequence diagram covers adding/updating expense tags and filtering the expense list by one tag.

**Review/fixes:** Initial design notes assumed a `Tag`/`ExpenseTag` join model. After checking the actual Prisma schema and code paths, revised the design to store normalized strings in `Expense.tags String[] @default([])`, use Prisma's single-tag `has` filter, and avoid separate deletion cleanup. Also clarified that create/update procedures reuse the shared `expenseFormSchema` and that the existing delete path remains unchanged. Updated the sequence diagram to show both mutation and list/filter flows.

### Prompt 3: Open and verify PlantUML diagrams

**Prompt summary:** Open `design/final/architecture.puml`, `design/final/data-model.puml`, and `design/final/sequence.puml` with the VS Code PlantUML extension; verify rendering, including the white-background preview check.

**AI-produced work:** Attempted to open the diagrams using the available editor/canvas tooling and checked for the VS Code CLI and local PlantUML renderers. Confirmed each file has one balanced `@startuml`/`@enduml` pair.

**Review/fixes and limitations:** The white-background preview could not be visually checked: this environment had no VS Code CLI, registered PlantUML canvas, or local PlantUML renderer. System package installation was permission-blocked and external render attempts were unavailable. The structural boundary check passed, but it does not establish that the diagrams render in the extension; visual/engine-level verification remains outstanding. No diagram edits were made as part of this preview check.

### Prompt 4: Record prompts and outputs

**Prompt summary:** Add AI_LOG.md entries for the architecture/data-model diagrams, the F4 expense trace and feature artifacts, and any manual edits or PlantUML preview troubleshooting.

**AI-produced work:** Updated this log to record the prompt summaries, outputs, review-driven change from a join model to a string array, and the unresolved white-preview check.

### Step 3: Implement F4 (Expense Tags)

**Prompt summary:** Read the feature plan and implement free-text expense tags end to end: update Prisma and add a migration, validate and normalize tags server-side, add expense-card display and single-tag list filtering, create at least three Jest unit tests, add an idempotent `seed:demo` script for `final-demo`, run the full Jest and TypeScript checks, update the plan with test results, and list files to commit. Do not edit `.devcontainer/` or existing migrations.

**AI-produced work:** Added `Expense.tags` as a normalized PostgreSQL string array with a new migration; connected Zod validation, create/update persistence, list query filtering, the expense form, tag chips, card labels, and English copy. Added tag-validation, API, input, and card tests. Added `npm run seed:demo` to create/upsert the demo group, three participants, and three expenses, including `trip` and `work` tags. Updated the feature plan with actual files and a test-results table.

**Verification:** `npm test` passed with 48 suites and 536 tests; `npm run check-types` passed. `npm run seed:demo` ran twice successfully, and a database query confirmed 3 participants, 3 expenses, and the expected tags. `npx prisma migrate status` reported the database schema up to date; `npm run check-formatting` passed. `npm run lint` exited successfully with warnings.

**Review/fixes:** Regenerated Prisma Client after the schema change and fixed the expense-list translation hook and card-test mocks found during verification. Left `.devcontainer/` and existing migration SQL files unchanged.
