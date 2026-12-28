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
- [ ] Optional level 3: login and roles

## How to run it
```
npm install
npm run dev
```
Then open http://localhost:3000.

## How to run the tests
```
npm test
```

## Database
The shared database is Neon Postgres. Copy `.env.example` to `.env.local`, set `DATABASE_URL`, and run `db/schema.sql` once in the Neon SQL editor.

## Made by
Saleh Mustufa, SMIT BootCamp 8.0
