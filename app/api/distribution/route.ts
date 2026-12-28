import { json, readBody, READ_ERROR, text } from "@/lib/api";
import { mutateDesk, readDesk } from "@/lib/db";
import { slipDetailFor, slipDetailsOn } from "@/lib/slip";

export const dynamic = "force-dynamic";

function isDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export async function GET(request: Request) {
  const date = new URL(request.url).searchParams.get("date") ?? "";
  if (!isDate(date)) {
    return json({ ok: false, error: "Date must look like 2026-12-14" }, 400);
  }

  try {
    const desk = await readDesk();
    return json({ ok: true, rations: slipDetailsOn(desk, date) });
  } catch {
    return json({ ok: false, error: READ_ERROR }, 503);
  }
}

export async function POST(request: Request) {
  const input = await readBody(request);
  if (!input) {
    return json({ ok: false, error: "Send the CNIC and date as JSON" }, 400);
  }

  const cnic = text(input.cnic);
  const date = text(input.date);
  if (!isDate(date)) {
    return json({ ok: false, error: "Date must look like 2026-12-14" }, 400);
  }

  const result = await mutateDesk((desk) => {
    const given = desk.distribute(cnic, date);
    if (!given.ok) return given;

    return {
      ok: true,
      slip: given.slip,
      package: given.package,
      ration: slipDetailFor(desk, given.slip),
    };
  });

  return json(result);
}
