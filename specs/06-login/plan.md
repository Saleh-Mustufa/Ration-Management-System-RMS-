# Plan: 06 Login

- Spec: specs/06-login/spec.md

> A plan says HOW. Do not add new rules here. If a rule is missing, add it to the spec first.

## 1. Approach
Keep the role rules pure in `lib/roles.ts` so they are tested without a database. Put the environment and session logic in a server-only `lib/auth.ts`. When `NEON_AUTH_BASE_URL` is missing, `session()` returns a preview user and review is allowed, so every existing page, test and build keeps working. When `NEON_AUTH_BASE_URL` is set, `session()` returns no user until the `@neon/auth` session check is connected; review is refused with one clear message (safe default). A small `/api/session` route feeds the menu so every screen shows the signed-in user or preview mode. The review action attaches the audit record to its response.

## 2. Files
| File | New or changed | What it does |
|---|---|---|
| lib/roles.ts | New | Pure email normalising, supervisor list parsing, `canApprove`, `roleFor` and `reviewAudit` |
| lib/auth.ts | New | Server-only preview/signed-in session, `canReviewNow()` guard and `reviewAuditFor()` |
| app/api/session/route.ts | New | Returns the current preview/signed-in session for the menu |
| app/api/families/route.ts | Changed | Guards the review action and returns the audit record on success |
| app/menu.tsx | Changed | Shows the signed-in user or preview mode beside the menu |
| app/globals.css | Changed | Small user chip style that fits the menu on phones |
| tests/06-login.test.ts | New | Pure tests for the role helper and the audit record (R47, R50) |
| .env.example | Changed | Placeholder names only: `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`, `SUPERVISOR_EMAILS` |
| README.md | Changed | Preview mode and the Neon Auth setup the user must do |

## 3. Data
No database table changes are needed for preview mode. The audit record is:
```
{ reviewedBy: "supervisor@example.org", decision: "approve", reviewedAt: "2026-12-28T10:00:00.000Z" }
```
If the client wants the audit saved in the database later, add `reviewed_by` and `reviewed_at` columns to `families` in `db/schema.sql` and map them in `lib/db-map.ts`; that is a follow-up change.

## 4. Functions
| Function | Input | Output | Rules |
|---|---|---|---|
| normalizeEmail(email) | any email text | trimmed lower-case email | R47 |
| parseSupervisors(value) | comma-separated list or undefined | clean supervisor emails | R47 |
| canApprove(email, supervisors) | a user email and the supervisor list | true or false | R47 |
| roleFor(email, supervisors) | a user email and the supervisor list | `supervisor` or `volunteer` | R47 |
| reviewAudit(email, decision, at) | reviewer email, decision and time | audit record | R50 |
| session() | none | `{ preview, user }` from env | R48, R49 |
| canReviewNow() | none | `{ ok: true }` or `{ ok: false, error }` | R48 |
| reviewAuditFor(decision) | decision | audit record or undefined | R50 |

## 5. Screens
- The shared menu shows a small chip with the user's email and role, or `Not signed in` when real sign-in is configured without a session. In preview mode it adds `preview`.
- In preview mode the Families screen works exactly as before.
- When review is refused, the Families screen shows the server's clear message in the existing red error box.

## 6. Test plan
| Test name | Checks criterion | Test file |
|---|---|---|
| R47-a: supervisor list matches case-insensitively | R47-a | tests/06-login.test.ts |
| R47-b: blank email and empty list entries are ignored | R47-b | tests/06-login.test.ts |
| R47-c: roleFor returns supervisor or volunteer | R47-c | tests/06-login.test.ts |
| R50-a: reviewAudit keeps email, decision and time | R50-a | tests/06-login.test.ts |
| R50-b: audit record has no CNIC | R50-b | tests/06-login.test.ts |

The preview/signed-in guard and menu chip need the running app, so they are checked by hand on the live link and by `npm run build`.

## 7. Risks
- **Locking out the live app:** the guard is bypassed in preview mode, so the deployed app (no Neon Auth settings) keeps working.
- **Unsafe default when Neon Auth URL is set without a session reader:** `session()` returns no user, so review is refused instead of allowed.
- **Leaking secrets:** only the email and role leave the server; the cookie secret and connection string never do.
- **Importing server-only code into a client page:** `lib/auth.ts` starts with `import "server-only"` and is only imported by route handlers.
- **Tests needing env:** the pure role helper takes the supervisor list as an argument, so tests set no env.

## 8. Level 3 setup (what the user must configure)
1. Create a Neon Auth project in the Neon dashboard and enable email sign-in.
2. Add `NEON_AUTH_BASE_URL` and `NEON_AUTH_COOKIE_SECRET` from the Neon Auth project to `.env.local` (or `.env`) and to the Vercel project's environment variables. Never commit them.
3. Add `SUPERVISOR_EMAILS` (comma-separated supervisor emails) to the same places.
4. Install the Neon Auth client after approval (`@neon/auth`), wire it to the base URL and cookie secret, and replace the `session()` placeholder in `lib/auth.ts` with the real session reader returning `{ email, role }`.
5. Sign in as a supervisor, approve one review family, and check that a volunteer account sees the refusal. Until step 4 is done, keep `NEON_AUTH_BASE_URL` unset so the app stays in preview mode.
