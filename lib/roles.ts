import type { ReviewDecision } from "./ration-desk";

export type Role = "supervisor" | "volunteer";

export type ReviewAudit = {
  reviewedBy: string;
  decision: ReviewDecision;
  reviewedAt: string;
};

/** Trims and lower-cases an email so matching is simple and predictable. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Reads a comma-separated supervisor list, ignoring spaces and empty entries. */
export function parseSupervisors(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((email) => normalizeEmail(email))
    .filter((email) => email !== "");
}

/** True only when the email is non-blank and appears in the supervisor list. */
export function canApprove(email: string, supervisors: readonly string[]): boolean {
  const wanted = normalizeEmail(email);
  if (wanted === "") return false;
  return supervisors.some((supervisor) => normalizeEmail(supervisor) === wanted);
}

export function roleFor(email: string, supervisors: readonly string[]): Role {
  return canApprove(email, supervisors) ? "supervisor" : "volunteer";
}

/** The audit record for one supervisor decision. It never holds a CNIC. */
export function reviewAudit(email: string, decision: ReviewDecision, reviewedAt: string): ReviewAudit {
  return { reviewedBy: normalizeEmail(email), decision, reviewedAt };
}
