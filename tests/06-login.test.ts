import { describe, expect, it } from "vitest";
import { canApprove, normalizeEmail, parseSupervisors, reviewAudit, roleFor } from "@/lib/roles";

describe("R47 role helper", () => {
  const list = parseSupervisors("supervisor@example.org, Lead@Example.org");

  it("R47-a: supervisor list matches case-insensitively", () => {
    expect(canApprove("lead@example.org", list)).toBe(true);
    expect(canApprove("SUPERVISOR@EXAMPLE.ORG", list)).toBe(true);
    expect(canApprove("volunteer@example.org", list)).toBe(false);
  });

  it("R47-b: a blank email and empty list entries are ignored", () => {
    expect(canApprove("", list)).toBe(false);
    expect(canApprove("   ", list)).toBe(false);
    expect(canApprove("", parseSupervisors(", ,"))).toBe(false);
    expect(parseSupervisors("  , Lead@Example.org ,, ")).toEqual(["lead@example.org"]);
    expect(parseSupervisors(undefined)).toEqual([]);
    expect(normalizeEmail("  Lead@Example.ORG ")).toBe("lead@example.org");
  });

  it("R47-c: roleFor returns supervisor or volunteer", () => {
    expect(roleFor("lead@example.org", list)).toBe("supervisor");
    expect(roleFor("volunteer@example.org", list)).toBe("volunteer");
  });
});

describe("R50 decision audit", () => {
  it("R50-a: reviewAudit keeps email, decision and time", () => {
    const at = "2026-12-28T10:00:00.000Z";
    expect(reviewAudit("  Lead@Example.org ", "approve", at)).toEqual({
      reviewedBy: "lead@example.org",
      decision: "approve",
      reviewedAt: at,
    });
    expect(reviewAudit("supervisor@example.org", "reject", at).decision).toBe("reject");
  });

  it("R50-b: an audit record has no CNIC", () => {
    const audit = reviewAudit("supervisor@example.org", "approve", "2026-12-28T10:00:00.000Z");
    const text = JSON.stringify(audit);

    expect(text).not.toContain("42101");
    expect(text).not.toContain("*******");
    expect(Object.keys(audit).sort()).toEqual(["decision", "reviewedAt", "reviewedBy"]);
  });
});
