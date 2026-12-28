# Spec: Login and roles (Optional Level 3)

- Feature: 06 Login
- Status: Checked
- Level: Optional Level 3 (preview mode and role rules done; live Neon Auth sign-in pending the user's Neon Auth project)

> A spec says WHAT and WHY. Do not write code, file names or libraries here.

## 1. Goal
At the desk anyone can currently press Approve or Reject on a family in review. Level 3 adds a signed-in user, a supervisor role for review decisions, and a record of who made each decision. Without real sign-in settings the app must still work in a clearly marked preview mode, so the desk is never locked out.

## 2. User stories
- As a volunteer, I want to see who is signed in, so that I know which account is being used at the desk.
- As a supervisor, I want only supervisors to approve or reject a family in review, so that a difficult case is decided by the right person.
- As the lead, I want to know who approved or rejected a family and when, so that decisions can be checked later.
- As the lead, I want the app to keep working before Neon Auth is connected, so that the desk can use the other features today.

## 3. Rules
- R47: A user is identified by an email address. A supervisor email list is comma-separated; spaces around each address are ignored, matching is case-insensitive, and empty entries are ignored. An email that is blank or not in the supervisor list is a volunteer. Only a supervisor can approve or reject a family in review.
- R48: When real sign-in is configured (`NEON_AUTH_BASE_URL` is set), the review action refuses a request from a signed-out user or a volunteer with a clear message and changes nothing. When real sign-in is not configured, the desk runs in preview mode: the review action still works as before, and no page or build breaks.
- R49: Every screen shows the signed-in user (email and role) in the shared menu. In preview mode it says the app is in preview and shows the preview user. The menu never shows a password, token or secret.
- R50: Every supervisor decision that succeeds carries an audit record: the reviewer email (normalised), the decision (`approve` or `reject`) and the time it was made. The audit record never contains a full CNIC.

## 4. Acceptance criteria
- R47-a: Given the supervisor list `supervisor@example.org, Lead@Example.org`, when `canApprove("lead@example.org", list)` is checked, then it is true; when `canApprove("volunteer@example.org", list)` is checked, then it is false.
- R47-b: Given a blank email or a list with empty entries, when `canApprove` is checked, then a blank email is never a supervisor and empty entries do not match.
- R47-c: Given an email in the supervisor list, when `roleFor(email, list)` is checked, then it is `supervisor`; otherwise it is `volunteer`.
- R48-a: Given real sign-in is not configured, when the review action is called in preview mode, then it is allowed and existing pages and tests still work.
- R48-b: Given real sign-in is configured and the user is signed out or a volunteer, when the review action is called, then it is refused with a clear message and nothing changes.
- R49-a: Given any screen is shown, when the menu is read, then the signed-in user or preview mode is shown without a secret.
- R50-a: Given a supervisor approves or rejects a family at a given time, when the audit record is built, then it holds the normalised reviewer email, the decision and the time.
- R50-b: Given the audit record is shown or returned, then it never contains a full CNIC.

## 5. Edge cases
- `SUPERVISOR_EMAILS` is missing or blank: nobody is a supervisor in real sign-in mode, so review is refused with a clear message. Preview mode still works.
- `NEON_AUTH_BASE_URL` is set but `NEON_AUTH_COOKIE_SECRET` is missing: treat sign-in as not connected, show the signed-out state, and refuse review; never crash a page or the build.
- A supervisor email typed with capitals or spaces still matches.
- Preview mode is clearly labelled so nobody mistakes it for real sign-in.
- The role check is pure and works without a database or network.
- No secret (cookie secret, token or connection string) is ever sent to the screen.

## 6. Not included
- Creating accounts, passwords, password reset or email delivery.
- Extra roles beyond volunteer and supervisor.
- Per-area or per-volunteer permissions.
- A full audit history screen or export.
- Login for the Level 2 database itself.
- Live Neon Auth verification without the user's Neon Auth project (documented setup step).

## 7. Questions and client answers
| Question | Client's answer |
|---|---|
| Which accounts are supervisors? | The emails in `SUPERVISOR_EMAILS`, comma-separated. Chosen by the developer until the client gives real emails. |
| What happens before Neon Auth is connected? | Preview mode: no sign-in, the desk keeps working, and the menu says preview. Chosen by the developer. |
| What does an audit record hold? | Reviewer email, decision and time. No CNIC. Chosen by the developer. |

## 8. Change log
- v1 (2026-12-28): first version, role rules, preview mode, session display and decision audit; real Neon Auth session wiring documented as a setup step for the user.
