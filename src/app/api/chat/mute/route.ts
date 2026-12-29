import { currentUser, isAdminEmail, json, readJson, sameOrigin } from "@/lib/server/auth";
import { db, hasDb } from "@/lib/server/db";

/** Owners stop (or allow again) a member posting in chat. */
export async function POST(request: Request) {
  if (!hasDb()) return json({ error: "Chat needs accounts." }, 503);
  if (!sameOrigin(request)) return json({ error: "Bad request." }, 403);
  const user = await currentUser();
  if (!user) return json({ error: "Sign in first." }, 401);
  if (!user.isAdmin) return json({ error: "Only the app owners can mute members." }, 403);

  let body: { userId?: unknown; muted?: unknown };
  try {
    body = (await readJson(request, 2000)) as typeof body;
  } catch {
    return json({ error: "Bad request." }, 400);
  }
  if (typeof body.userId !== "string" || !/^[0-9a-f-]{36}$/.test(body.userId) || typeof body.muted !== "boolean") {
    return json({ error: "Bad request." }, 400);
  }

  const pool = await db();
  const target = await pool.query("SELECT email FROM users WHERE id = $1", [body.userId]);
  if (target.rows.length === 0) return json({ error: "Not found." }, 404);
  if (isAdminEmail(target.rows[0].email)) return json({ error: "Owners cannot be muted." }, 400);

  await pool.query("UPDATE users SET muted_at = CASE WHEN $2 THEN now() ELSE NULL END WHERE id = $1", [
    body.userId,
    body.muted,
  ]);
  return json({ ok: true });
}
