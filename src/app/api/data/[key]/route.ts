import { currentUser, json, readJson, sameOrigin } from "@/lib/server/auth";
import { db, hasDb } from "@/lib/server/db";
import { USER_KEYS } from "@/lib/keys";

export async function PUT(request: Request, { params }: { params: Promise<{ key: string }> }) {
  if (!hasDb()) return json({ error: "Accounts are not set up." }, 503);
  if (!sameOrigin(request)) return json({ error: "Bad request." }, 403);
  const user = await currentUser();
  if (!user) return json({ error: "Sign in first." }, 401);

  const { key } = await params;
  if (!(USER_KEYS as readonly string[]).includes(key)) return json({ error: "Unknown key." }, 404);

  let body: { value?: unknown };
  try {
    body = (await readJson(request)) as typeof body;
  } catch {
    return json({ error: "Bad request." }, 400);
  }
  if (body === null || typeof body !== "object" || !("value" in body)) {
    return json({ error: "Bad request." }, 400);
  }

  const pool = await db();
  await pool.query(
    `INSERT INTO user_data (user_id, key, value) VALUES ($1, $2, $3::jsonb)
     ON CONFLICT (user_id, key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
    [user.id, key, JSON.stringify(body.value ?? null)],
  );
  return json({ ok: true });
}
