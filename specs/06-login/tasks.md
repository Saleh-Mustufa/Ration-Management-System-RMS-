# Tasks: 06 Login (Optional Level 3)

- Plan: specs/06-login/plan.md

> Each task takes 30 minutes or less. Write tests before code. Tick [x] only when the check passes.

- [x] 1 (R47, R50): Write the role helper and audit record tests | Files: tests/06-login.test.ts | Done when: the tests run and fail because lib/roles.ts does not exist
- [x] 2 (R47, R50): Build the pure role helper and audit record | Files: lib/roles.ts | Done when: the tests pass
- [x] 3 (R48, R49): Build the server-only preview/signed-in session and review guard | Files: lib/auth.ts | Done when: `npm run build` passes with no auth env and preview mode allows review
- [x] 4 (R49): Add the session route and show the user or preview mode in the menu | Files: app/api/session/route.ts, app/menu.tsx, app/globals.css | Done when: by hand, every screen shows the preview user and no secret appears
- [x] 5 (R48, R50): Guard the review action and attach the audit record | Files: app/api/families/route.ts | Done when: preview mode still approves and rejects, and the response carries the audit record without a CNIC
- [x] 6 (R48, R49): Add the Level 3 placeholder names and setup docs | Files: .env.example, README.md | Done when: only names are in `.env.example` and README explains preview mode and what the user must configure
- [ ] 7 (R48, R49): Connect the real Neon Auth session reader and verify sign-in on the live link | Files: lib/auth.ts, package.json | Done when: the user's Neon Auth credentials are set, a supervisor signs in and approves one family, and a volunteer is refused. Waiting on the user's Neon Auth project; keep preview mode until then.
