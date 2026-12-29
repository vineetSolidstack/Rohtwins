import { currentUser, json, sameOrigin } from "@/lib/server/auth";
import { db, hasDb } from "@/lib/server/db";

/** Removes a message. Members can remove their own; owners can remove any. */
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!hasDb()) return json({ error: "Chat needs accounts." }, 503);
  if (!sameOrigin(request)) return json({ error: "Bad request." }, 403);
  const user = await currentUser();
  if (!user) return json({ error: "Sign in first." }, 401);

  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return json({ error: "Not found." }, 404);

  const pool = await db();
  const { rowCount } = await pool.query(
    `UPDATE chat_messages SET deleted_at = now()
     WHERE id = $1 AND deleted_at IS NULL AND ($2::boolean OR user_id = $3)`,
    [id, user.isAdmin, user.id],
  );
  if (!rowCount) return json({ error: "Not found." }, 404);
  return json({ ok: true });
}
