import { createSession, hashPassword, json, readJson, sameOrigin } from "@/lib/server/auth";
import { db, hasDb } from "@/lib/server/db";

export async function POST(request: Request) {
  if (!hasDb()) return json({ error: "Accounts are not set up." }, 503);
  if (!sameOrigin(request)) return json({ error: "Bad request." }, 403);

  let body: { email?: unknown; name?: unknown; password?: unknown };
  try {
    body = (await readJson(request, 2000)) as typeof body;
  } catch {
    return json({ error: "Bad request." }, 400);
  }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) {
    return json({ error: "Enter a valid email address." }, 400);
  }
  if (name.length < 1 || name.length > 60) return json({ error: "Enter your name." }, 400);
  if (password.length < 8 || password.length > 200) {
    return json({ error: "Use a password of at least 8 characters." }, 400);
  }

  const pool = await db();
  const { rows } = await pool.query(
    `INSERT INTO users (email, name, password_hash) VALUES ($1, $2, $3)
     ON CONFLICT (email) DO NOTHING RETURNING id`,
    [email, name, await hashPassword(password)],
  );
  if (rows.length === 0) {
    return json({ error: "An account with this email already exists. Sign in instead." }, 409);
  }
  await createSession(rows[0].id);
  return json({ ok: true });
}
