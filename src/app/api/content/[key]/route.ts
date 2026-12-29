import { currentUser, json, readJson, sameOrigin } from "@/lib/server/auth";
import { db, hasDb } from "@/lib/server/db";
import { CONTENT_KEYS } from "@/lib/keys";

/** Shared exercises and programs. Only the app owner can change them. */
export async function PUT(request: Request, { params }: { params: Promise<{ key: string }> }) {
  if (!hasDb()) return json({ error: "Accounts are not set up." }, 503);
  if (!sameOrigin(request)) return json({ error: "Bad request." }, 403);
  const user = await currentUser();
  if (!user) return json({ error: "Sign in first." }, 401);
  if (!user.isAdmin) return json({ error: "Only the app owner can change content." }, 403);

  const { key } = await params;
  if (!(CONTENT_KEYS as readonly string[]).includes(key)) return json({ error: "Unknown key." }, 404);

  let body: { value?: unknown };
  try {
    body = (await readJson(request, 4_000_000)) as typeof body;
  } catch {
    return json({ error: "Bad request." }, 400);
  }
  if (!Array.isArray(body?.value)) return json({ error: "Bad request." }, 400);

  const pool = await db();
  await pool.query(
    `INSERT INTO content (key, value) VALUES ($1, $2::jsonb)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
    [key, JSON.stringify(body.value)],
  );
  return json({ ok: true });
}
