import { connection } from "next/server";
import { currentUser, json } from "@/lib/server/auth";
import { db, hasDb } from "@/lib/server/db";
import { hasMail } from "@/lib/server/mail";
import { hasStorage } from "@/lib/server/storage";

/** Who is signed in, plus everything the app needs to start: shared content and the user's data. */
export async function GET() {
  await connection(); // always answer per request, never from the build
  if (!hasDb()) return json({ mode: "local" });

  const user = await currentUser();
  if (!user) return json({ mode: "accounts", user: null, reset: hasMail() });

  const pool = await db();
  const [data, content] = await Promise.all([
    pool.query("SELECT key, value FROM user_data WHERE user_id = $1", [user.id]),
    pool.query("SELECT key, value FROM content"),
  ]);
  return json({
    mode: "accounts",
    user,
    uploads: user.isAdmin && hasStorage(),
    data: Object.fromEntries(data.rows.map((r) => [r.key, r.value])),
    content: Object.fromEntries(content.rows.map((r) => [r.key, r.value])),
  });
}
