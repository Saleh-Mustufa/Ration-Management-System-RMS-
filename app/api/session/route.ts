import { json } from "@/lib/api";
import { session } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  return json({ ok: true, ...session() });
}
