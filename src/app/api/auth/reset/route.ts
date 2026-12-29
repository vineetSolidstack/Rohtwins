import { createSession, hashPassword, json, readJson, sameOrigin, sha256 } from "@/lib/server/auth";
import { db, hasDb } from "@/lib/server/db";

/** Sets a new password from a reset link, signs out every other device, and signs in here. */
export async function POST(request: Request) {
  if (!hasDb()) return json({ error: "Accounts are not set up." }, 503);
  if (!sameOrigin(request)) return json({ error: "Bad request." }, 403);

  let body: { token?: unknown; password?: unknown };
  try {
    body = (await readJson(request, 2000)) as typeof body;
  } catch {
    return json({ error: "Bad request." }, 400);
  }
  const token = typeof body.token === "string" ? body.token : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (password.length < 8 || password.length > 200) {
    return json({ error: "Use a password of at least 8 characters." }, 400);
  }

  const pool = await db();
  // Claiming the token and checking it are one statement, so a link can never be used twice.
  const claimed = await pool.query(
    `UPDATE password_resets SET used_at = now()
     WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()
     RETURNING user_id`,
    [sha256(token)],
  );
  if (claimed.rows.length === 0) {
    return json({ error: "This reset link has expired or was already used. Ask for a new one." }, 400);
  }
  const userId = claimed.rows[0].user_id;

  const user = await pool.query(
    "UPDATE users SET password_hash = $1 WHERE id = $2 RETURNING email",
    [await hashPassword(password), userId],
  );
  await pool.query("DELETE FROM sessions WHERE user_id = $1", [userId]);
  await pool.query("UPDATE password_resets SET used_at = now() WHERE user_id = $1 AND used_at IS NULL", [userId]);
  await pool.query("DELETE FROM auth_attempts WHERE email = $1", [user.rows[0].email]);
  await createSession(userId);
  return json({ ok: true });
}
