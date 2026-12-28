import "server-only";
import { canApprove, normalizeEmail, parseSupervisors, reviewAudit, roleFor } from "./roles";
import type { ReviewAudit, Role } from "./roles";
import type { ReviewDecision } from "./ration-desk";

export type SessionUser = { email: string; role: Role };
export type SessionInfo = { preview: boolean; user: SessionUser | null };

const PREVIEW_EMAIL = "supervisor@rationdesk.example";

/** Real sign-in is on only when a Neon Auth base URL is set. */
export function authConfigured(): boolean {
  return Boolean(process.env.NEON_AUTH_BASE_URL);
}

export function supervisors(): string[] {
  return parseSupervisors(process.env.SUPERVISOR_EMAILS);
}

/**
 * The current session. Without Neon Auth settings the app runs in preview mode:
 * no sign-in, the desk keeps working, and the menu says preview.
 * With Neon Auth settings but no session reader connected yet, no user is signed in.
 */
export function session(): SessionInfo {
  if (!authConfigured()) {
    const email = normalizeEmail(process.env.PREVIEW_USER_EMAIL || PREVIEW_EMAIL);
    const list = supervisors();
    const role: Role = list.length === 0 ? "supervisor" : roleFor(email, list);
    return { preview: true, user: { email, role } };
  }

  // Real Neon Auth session reading waits for the user's Neon Auth project.
  // See specs/06-login/plan.md section 8.
  return { preview: false, user: null };
}

/** Guard for the review action. Preview mode is allowed so the desk is never locked out. */
export function canReviewNow(): { ok: true; user: SessionUser | null } | { ok: false; error: string } {
  const current = session();
  if (current.preview) return { ok: true, user: current.user };
  if (!current.user) {
    return { ok: false, error: "Please sign in to approve or reject a family." };
  }
  if (!canApprove(current.user.email, supervisors())) {
    return { ok: false, error: "Only a supervisor can approve or reject a family." };
  }
  return { ok: true, user: current.user };
}

export function reviewAuditFor(decision: ReviewDecision): ReviewAudit | undefined {
  const current = session();
  if (!current.user) return undefined;
  return reviewAudit(current.user.email, decision, new Date().toISOString());
}
