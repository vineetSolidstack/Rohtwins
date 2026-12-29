import { endSession, json, sameOrigin } from "@/lib/server/auth";
import { hasDb } from "@/lib/server/db";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ error: "Bad request." }, 403);
  if (hasDb()) await endSession();
  return json({ ok: true });
}
