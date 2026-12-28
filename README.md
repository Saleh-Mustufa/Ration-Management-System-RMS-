# Ration Desk

**Live app:** https://ration-management-system-rms.vercel.app

A web app for a welfare desk in Karachi. Volunteers register families, check and correct stock, give monthly ration with a slip number, and download a monthly report. A supervisor can approve or reject families that are in review.

## Features
- [x] Feature 1: Families
- [x] Feature 2: Stock
- [x] Feature 3: Distribution day
- [x] Feature 4: Monthly report
- [x] Change 1: new look and Home summary
- [x] Change 2: supervisor review and editing families
- [x] Optional level 2: database (Neon Postgres)
- [ ] Optional level 3: login and roles (spec, role rules and preview mode done; live Neon Auth sign-in needs the user's Neon Auth setup)

## How to run it
```
npm install
npm run dev
```
Then open http://localhost:3000.

## How to check the build
```
npm run build
```

## How to run the tests
```
npm test
```

## Environment
Copy `.env.example` to `.env.local` (or `.env`) and fill in the values. Both `.env` and `.env.local` are ignored by git; never commit either one. The app builds and all tests pass with no env file at all.

## Database
The shared database is Neon Postgres. Set `DATABASE_URL` in `.env.local` (or `.env`) for local work, and in the Vercel project's environment variables for the live app. Run `db/schema.sql` once in the Neon SQL editor; it is safe to run again.

## Login and roles (Optional level 3)
Level 3 is partly ready in preview mode; real Neon Auth sign-in still needs your Neon Auth project.
- **Without `NEON_AUTH_BASE_URL`:** the app runs in preview mode. No sign-in is required, all existing pages and actions work, and the menu shows a preview user.
- **Role rules:** `SUPERVISOR_EMAILS` is a comma-separated list of supervisor emails. `lib/roles.ts` decides who can approve or reject a family, and `lib/auth.ts` guards the review action when real sign-in is configured.
- **To finish real sign-in, the user must configure Neon Auth:** create a Neon Auth project, set `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET` and `SUPERVISOR_EMAILS` in Vercel (and `.env.local`), then connect the `@neon/auth` session check in `lib/auth.ts` (`session()` currently returns no user when `NEON_AUTH_BASE_URL` is set). See `specs/06-login/plan.md` for the exact steps.

## Made by
Saleh Mustufa, SMIT BootCamp 8.0
