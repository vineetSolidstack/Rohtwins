import { connection } from "next/server";
import { currentUser, isAdminEmail, json, readJson, sameOrigin } from "@/lib/server/auth";
import { db, hasDb } from "@/lib/server/db";

const MAX_LENGTH = 500;
const BURST = 5; // messages per 20 seconds, per member

interface Row {
  id: string;
  user_id: string;
  name: string;
  email: string;
  muted_at: Date | null;
  body: string;
  created_at: Date;
}

/** New messages since `after`, or the latest 50. Emails never leave the server. */
export async function GET(request: Request) {
  await connection();
  if (!hasDb()) return json({ error: "Chat needs accounts." }, 503);
  const user = await currentUser();
  if (!user) return json({ error: "Sign in first." }, 401);

  const after = Number(new URL(request.url).searchParams.get("after") ?? 0);
  const pool = await db();
  const select = `SELECT m.id, m.user_id, u.name, u.email, u.muted_at, m.body, m.created_at
                  FROM chat_messages m JOIN users u ON u.id = m.user_id
                  WHERE m.deleted_at IS NULL`;
  const { rows } =
    Number.isInteger(after) && after > 0
      ? await pool.query<Row>(`${select} AND m.id > $1 ORDER BY m.id LIMIT 100`, [after])
      : await pool.query<Row>(
          `SELECT * FROM (${select} ORDER BY m.id DESC LIMIT 50) latest ORDER BY id`,
        );
  // Lets open chats drop messages an owner or the author removed recently.
  const removed = await pool.query(
    "SELECT id FROM chat_messages WHERE deleted_at > now() - interval '10 minutes'",
  );

  return json({
    messages: rows.map((r) => ({
      id: Number(r.id),
      name: r.name,
      body: r.body,
      at: r.created_at,
      mine: r.user_id === user.id,
      owner: isAdminEmail(r.email),
      // Only owners get what they need to mute someone.
      ...(user.isAdmin ? { authorId: r.user_id, muted: r.muted_at !== null } : {}),
    })),
    removed: removed.rows.map((r) => Number(r.id)),
  });
}

export async function POST(request: Request) {
  if (!hasDb()) return json({ error: "Chat needs accounts." }, 503);
  if (!sameOrigin(request)) return json({ error: "Bad request." }, 403);
  const user = await currentUser();
  if (!user) return json({ error: "Sign in first." }, 401);

  let body: { body?: unknown };
  try {
    body = (await readJson(request, 4000)) as typeof body;
  } catch {
    return json({ error: "Bad request." }, 400);
  }
  const text = typeof body.body === "string" ? body.body.trim() : "";
  if (text.length === 0 || text.length > MAX_LENGTH) {
    return json({ error: `Messages can be up to ${MAX_LENGTH} characters.` }, 400);
  }

  const pool = await db();
  const state = await pool.query(
    `SELECT u.muted_at,
            (SELECT count(*)::int FROM chat_messages
             WHERE user_id = u.id AND created_at > now() - interval '20 seconds') AS recent
     FROM users u WHERE u.id = $1`,
    [user.id],
  );
  if (state.rows[0].muted_at) return json({ error: "You have been muted by the owners." }, 403);
  if (state.rows[0].recent >= BURST) {
    return json({ error: "You are sending messages too fast. Wait a few seconds." }, 429);
  }

  await pool.query("INSERT INTO chat_messages (user_id, body) VALUES ($1, $2)", [user.id, text]);
  return json({ ok: true });
}
