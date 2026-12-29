import { createSession, hashPassword, json, readJson, sameOrigin, verifyPassword } from "@/lib/server/auth";
import { db, hasDb } from "@/lib/server/db";

const MAX_FAILURES = 8; // per email, per 15 minutes

export async function POST(request: Request) {
  if (!hasDb()) return json({ error: "Accounts are not set up." }, 503);
  if (!sameOrigin(request)) return json({ error: "Bad request." }, 403);

  let body: { email?: unknown; password?: unknown };
  try {
    body = (await readJson(request, 2000)) as typeof body;
  } catch {
    return json({ error: "Bad request." }, 400);
  }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 200) : "";
  const password = typeof body.password === "string" ? body.password.slice(0, 200) : "";
  if (!email || !password) return json({ error: "Enter your email and password." }, 400);

  const pool = await db();
  const recent = await pool.query(
    "SELECT count(*)::int AS n FROM auth_attempts WHERE email = $1 AND at > now() - interval '15 minutes'",
    [email],
  );
  if (recent.rows[0].n >= MAX_FAILURES) {
    return json({ error: "Too many attempts. Try again in 15 minutes." }, 429);
  }

  const { rows } = await pool.query("SELECT id, password_hash FROM users WHERE email = $1", [email]);
  // Hash even when the account is missing so timing does not reveal which emails exist.
  const ok = rows.length > 0
    ? await verifyPassword(password, rows[0].password_hash)
    : (await hashPassword(password), false);

  if (!ok) {
    await pool.query("INSERT INTO auth_attempts (email) VALUES ($1)", [email]);
    await pool.query("DELETE FROM auth_attempts WHERE at < now() - interval '1 day'");
    return json({ error: "Wrong email or password." }, 401);
  }
  await createSession(rows[0].id);
  return json({ ok: true });
}
