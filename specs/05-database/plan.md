# Plan: 05 Database

- Spec: specs/05-database/spec.md

> A plan says HOW. Do not add new rules here. If a rule is missing, add it to the spec first.

## 1. Approach
Keep every rule in `lib/ration-desk.ts` and keep the contract unchanged. Add a server-only data layer that loads the four tables into the same saved-data shape the desk already accepts, lets the existing rules run in memory, and writes the result back in one transaction. A Postgres advisory lock makes writes take turns, so the duplicate-CNIC, 30-day and slip rules stay true when two devices save together. Screens talk to the server through App Router route handlers and receive masked CNICs only; no page imports the database file. Tests cover the pure row mapping, the saved slip counter, masking and the setup SQL, and need no database.

## 2. Files
| File | New or changed | What it does |
|---|---|---|
| db/schema.sql | New | Creates families, stock, distributions and slip_counters; unique CNIC; stock starts at 0; safe to run twice |
| lib/db-map.ts | New | Pure mapping between database rows and the saved-data shape, keeping the family `id` and building masked list items; no database connection |
| lib/db.ts | New | Server-only connection, read, and all-or-nothing save; connection opened only inside functions |
| lib/desk-api.ts | New | Client-only helpers for JSON reads and writes; one clear connection message |
| app/api/home/route.ts | New | Home numbers for a date |
| app/api/families/route.ts | New | List masked families with their `id`; register, edit and review by `id` |
| app/api/stock/route.ts | New | Read stock and low items; add or correct one item |
| app/api/distribution/route.ts | New | Give a ration for today; list today's masked rations |
| app/api/report/route.ts | New | Monthly report numbers and not-served list |
| app/api/report/csv/route.ts | New | Download the monthly CSV |
| app/page.tsx | Changed | Load the Home numbers from the API instead of browser storage |
| app/families/page.tsx | Changed | Register and list through the API; masked CNICs only |
| app/stock/page.tsx | Changed | Add and correct stock through the API |
| app/distribution/page.tsx | Changed | Give ration through the API; show the slip card and list today's masked rations |
| app/report/page.tsx | Changed | Build the report and CSV from the API |
| tests/05-database.test.ts | New | 6 tests for the mapping, slip counter, masking, family id and setup SQL |
| .env.example | Changed | Placeholder names only: Neon `DATABASE_URL`, plus Level 3 `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET` and `SUPERVISOR_EMAILS`; no values |
| package.json, package-lock.json | Changed | Adds the `postgres` client (postgres.js), only with approval |
| lib/ration-desk.ts | Unchanged | All rules and the contract stay as they are |
| AGENTS.md | Changed | Section 10 unchanged; section 7 branch example fixed to `feature/01-families` |

## 3. Data

Four separate tables, one record per thing, never one big text field.

```
families
{ id: 1, cnic: "42101-1234567-1", name: "Fatima Bibi", phone: "03001234567",
  area: "Orangi", members: 10, income: 40000, status: "eligible", created_at: "..." }

stock
{ item: "flour", quantity: 40 }   -- one row for each of the five items

distributions
{ id: 1, slip: "2026-12-001", cnic: "42101-1234567-1", given_on: "2026-12-20",
  flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 }

slip_counters
{ month: "2026-12", last_number: 1 }
```

- `families.id` keeps registration order, which R25 needs.
- `families.cnic` is unique, so the database also stops a duplicate (R45).
- `distributions.slip` is unique, so two rations can never share a slip.
- `slip_counters` saves the last slip number for each month (R44). The existing rule still builds the next slip from the saved rations; the counter is saved alongside for the record and is rebuilt from the rations after every save.
- The full CNIC stays on the server. API responses replace it with `maskCnic(...)` (R42).
- `families.id` is returned with each masked family row. Edit and review send that `id`, and the rules still get the family's full CNIC on the server only. Two families with the same masked CNIC therefore stay separate (R42, and the Change 2 fix in specs/01-families/plan.md).
- A failed save rolls back the whole transaction, so nothing is half-written (R43).

## 4. Functions
| Function | Input | Output | Rules |
|---|---|---|---|
| rowsToDeskData(rows) | families, stock, distributions rows | data `createRationDesk` accepts | R40, R41 |
| deskDataToRows(data) | data from `desk.getData()` | rows for the four tables | R40, R44 |
| lastSlipByMonth(distributions) | distribution rows | `{ "2026-12": 3 }` | R44 |
| maskFamilyRows(families) | family rows with full CNIC | the same rows with `maskCnic(...)` and the `id` kept | R42 |
| familyList(data) | desk data with saved families | masked list rows with `id` | R42 |
| findFamilyById(data, id) | desk data and a family `id` | the matching saved family, or undefined | R42 |
| readDesk() | none | a `RationDesk` built from the database | R40 |
| mutateDesk(work) | a rule call that returns a `Result` | the same result; saves only when `ok` | R43, R44, R45 |

- `readDesk` and `mutateDesk` live in `lib/db.ts` and only run on the server. The database client is created inside the function, never at the top of the file, so `npm test` and `npm run build` work without `DATABASE_URL`.
- `mutateDesk` opens a transaction, takes one advisory lock, loads the desk, runs the existing rule, and saves only on success. On any database error it rolls back and returns `{ ok: false, error: "Could not save to the database. Please try again." }`.
- No new name is added to `lib/ration-desk.ts`; the hidden rule tests keep calling the same functions.

## 5. Screens
- Home: loads the three numbers from `/api/home?today=...`; shows a short loading line and one clear error if the database is not reachable.
- Families: posts the form to `/api/families`; shows one error message, the status, and a table with masked CNICs only.
- Stock: loads `/api/stock`; posts to add or correct; shows the current amounts and the low items.
- Distribution: posts the typed CNIC and today's date to `/api/distribution`; shows the slip and package, or one clear error; lists today's rations with masked CNICs.
- Report: loads `/api/report?month=...`; the download button opens `/api/report/csv?month=...`; the CSV has masked CNICs only.
- Every screen shows a loading state while the request runs and a retry-friendly message when the database pauses or fails.

## 6. Test plan
| Test name | Checks criterion | Test file |
|---|---|---|
| R40-a maps separate rows into one desk | R40-a | tests/05-database.test.ts |
| R44-a saves the last slip number for a month | R44-a | tests/05-database.test.ts |
| R42-a screen family rows use the masked CNIC | R42-a | tests/05-database.test.ts |
| R42-b two families with the same mask keep separate ids | R42-b | tests/05-database.test.ts |
| R46-a setup SQL makes the four separate tables | R46-a | tests/05-database.test.ts |
| R45-a setup SQL keeps the CNIC unique | R45-a | tests/05-database.test.ts |

All old tests in `tests/01` to `tests/04` stay unchanged and must pass without a database (R41-a). The criteria that need a live database (R40-b to R40-d, R42-b live edit path, R43-a, R43-b, R44-b, R45-a, R46-b) are checked by hand on the live link, as the card asks.

## 7. Risks
- **No database in CI:** importing a client at the top of a file breaks tests and the build. Keep the connection inside functions and never import `lib/db.ts` from a `"use client"` page.
- **Two devices at once:** two saves could break R7 or R21. The advisory lock plus the unique CNIC and slip constraints protect both.
- **Half-saved data:** a crash between stock and ration writes would be wrong. Load, rule and save run in one transaction.
- **Full CNIC leak:** the API must return masked rows only; check every response and the CSV by hand.
- **Free Neon pause:** the first request after a quiet period is slow. Show a loading state, then a clear retry message.
- **Next.js 16.5.1:** read the guides in `node_modules/next/dist/docs/` before writing route handlers and pages.
- **Database client choice:** the `postgres` package (postgres.js) is used instead of a heavier ORM or `pg`. It is small, works over HTTP fetch on Vercel's serverless runtime, supports tagged SQL, and `prepare: false` suits Neon's pooled connection. It is server-only and imported inside `lib/db.ts` functions, so tests and builds need no database. Install was approved by the user for Level 2.
- **New package:** the Postgres client needs your approval before `npm install` (approved).
- **Old browser data:** it is not migrated; the database becomes the only source, as recorded in the spec.

## Level 2: shared database (R40 to R46)

### Database client decision
Use `postgres` (postgres.js), version 4.x, as the only database driver. It is small, has no build step, runs on Vercel serverless and Neon's pooled endpoint with `prepare: false`, and keeps SQL close to the queries in `lib/db.ts`. No ORM is added, so all rules stay in `lib/ration-desk.ts`. `lib/db-map.ts` stays pure and testable without a database.

### Setup
1. Create a Neon project on the free plan in a region close to Pakistan (for example Singapore).
2. Run `db/schema.sql` in the Neon SQL editor.
3. Put the Neon connection string in `.env.local` (or `.env`) as `DATABASE_URL=...` (never commit either file), and add the same value to the Vercel project's environment variables.
4. Install the Postgres client after approval, and commit `package.json` and `package-lock.json`.
5. Open the live link on two devices and check the same data on both.

### Commit points
- `Level 2: specs updated` after this plan and the tasks are approved.
- `Level 2: tests (failing)` after the new tests are written and red.
- One commit per green task after that, and a final `Level 2: shared database`.

### Checks before the PR
- `npm test` passes with no database settings.
- `npm run build` passes with no database settings.
- Clearing the browser's data and opening a private window still show the saved desk.
- Two devices show the same families, stock and rations.
- The full CNIC never appears on a screen, in a response or in the CSV.
- The PR is green.
