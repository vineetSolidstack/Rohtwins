import { randomBytes } from "node:crypto";
import { after } from "next/server";
import { json, readJson, sameOrigin, sha256 } from "@/lib/server/auth";
import { db, hasDb } from "@/lib/server/db";
import { hasMail, sendPasswordReset } from "@/lib/server/mail";

const MAX_PER_HOUR = 3; // reset emails per account

/** Emails a one-time reset link. Answers the same way whether or not the account exists. */
export async function POST(request: Request) {
  if (!hasDb() || !hasMail()) return json({ error: "Password reset is not set up." }, 503);
  if (!sameOrigin(request)) return json({ error: "Bad request." }, 403);

  let body: { email?: unknown };
  try {
    body = (await readJson(request, 2000)) as typeof body;
  } catch {
    return json({ error: "Bad request." }, 400);
  }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 200) : "";
  if (!email) return json({ error: "Enter your email." }, 400);

  // The lookup and the email happen after the response, so timing reveals nothing.
  after(async () => {
    try {
      const pool = await db();
      const { rows } = await pool.query("SELECT id, name FROM users WHERE email = $1", [email]);
      if (rows.length === 0) return;
      const recent = await pool.query(
        "SELECT count(*)::int AS n FROM password_resets WHERE user_id = $1 AND created_at > now() - interval '1 hour'",
        [rows[0].id],
      );
      if (recent.rows[0].n >= MAX_PER_HOUR) return;

      const token = randomBytes(32).toString("base64url");
      await pool.query(
        "INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES ($1, $2, now() + interval '1 hour')",
        [sha256(token), rows[0].id],
      );
      await pool.query("DELETE FROM password_resets WHERE expires_at < now() - interval '1 day'");
      await sendPasswordReset(email, rows[0].name, token);
    } catch (err) {
      console.error("password reset email failed", err);
    }
  });

  return json({ ok: true });
}
