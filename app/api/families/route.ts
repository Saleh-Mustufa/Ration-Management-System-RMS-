import { json, numeric, readBody, READ_ERROR, text } from "@/lib/api";
import { canReviewNow, reviewAuditFor } from "@/lib/auth";
import { mutateDesk, readDesk } from "@/lib/db";
import { familyList, findFamilyById } from "@/lib/db-map";

export const dynamic = "force-dynamic";

const MISSING_ID = "Choose a family from the list and try again.";
const UNKNOWN_ID = "No family is saved with that id. Refresh the list and try again.";

function idText(value: unknown): string {
  if (typeof value === "number" && Number.isInteger(value)) return String(value);
  if (typeof value === "string") return value.trim();
  return "";
}

export async function GET() {
  try {
    const desk = await readDesk();
    return json({ ok: true, families: familyList(desk.getData()) });
  } catch {
    return json({ ok: false, error: READ_ERROR }, 503);
  }
}

export async function POST(request: Request) {
  const input = await readBody(request);
  if (!input) {
    return json({ ok: false, error: "Send the family details as JSON" }, 400);
  }

  const action = text(input.action);

  if (action === "edit") {
    const id = idText(input.id);
    if (id === "") {
      return json({ ok: false, error: MISSING_ID }, 400);
    }

    const result = await mutateDesk((desk) => {
      const family = findFamilyById(desk.getData(), id);
      if (!family) return { ok: false, error: UNKNOWN_ID };

      return desk.editFamily(family.cnic, {
        name: text(input.name),
        phone: text(input.phone),
        area: text(input.area),
        members: numeric(input.members),
        income: numeric(input.income),
      });
    });

    return json(result);
  }

  if (action === "review") {
    const decision = text(input.decision);
    if (decision !== "approve" && decision !== "reject") {
      return json({ ok: false, error: "Decision must be approve or reject" }, 400);
    }

    const guard = canReviewNow();
    if (!guard.ok) {
      return json({ ok: false, error: guard.error }, 403);
    }

    const id = idText(input.id);
    if (id === "") {
      return json({ ok: false, error: MISSING_ID }, 400);
    }

    const audit = reviewAuditFor(decision);
    const result = await mutateDesk((desk) => {
      const family = findFamilyById(desk.getData(), id);
      if (!family) return { ok: false, error: UNKNOWN_ID };

      return desk.reviewFamily(family.cnic, decision);
    });

    if (result.ok && audit) return json({ ...result, audit });
    return json(result);
  }

  if (action !== "") {
    return json({ ok: false, error: "Unknown action" }, 400);
  }

  const result = await mutateDesk((desk) =>
    desk.registerFamily({
      name: text(input.name),
      cnic: text(input.cnic),
      phone: text(input.phone),
      area: text(input.area),
      members: numeric(input.members),
      income: numeric(input.income),
    }),
  );

  return json(result);
}
