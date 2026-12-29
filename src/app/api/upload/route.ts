import { currentUser, json, readJson, sameOrigin } from "@/lib/server/auth";
import { hasDb } from "@/lib/server/db";
import { createVideoUpload, hasStorage, MAX_VIDEO_BYTES, VIDEO_TYPES } from "@/lib/server/storage";

/** Owners ask here for a link to upload one exercise video straight to storage. */
export async function POST(request: Request) {
  if (!hasDb() || !hasStorage()) return json({ error: "Video upload is not set up." }, 503);
  if (!sameOrigin(request)) return json({ error: "Bad request." }, 403);
  const user = await currentUser();
  if (!user) return json({ error: "Sign in first." }, 401);
  if (!user.isAdmin) return json({ error: "Only the app owners can upload videos." }, 403);

  let body: { contentType?: unknown; size?: unknown };
  try {
    body = (await readJson(request, 2000)) as typeof body;
  } catch {
    return json({ error: "Bad request." }, 400);
  }
  const contentType = typeof body.contentType === "string" ? body.contentType : "";
  const size = typeof body.size === "number" ? body.size : 0;
  if (!(contentType in VIDEO_TYPES)) {
    return json({ error: "Use an MP4, WebM or MOV video." }, 400);
  }
  if (!Number.isInteger(size) || size <= 0 || size > MAX_VIDEO_BYTES) {
    return json({ error: "The video must be 500 MB or smaller." }, 400);
  }
  return json(await createVideoUpload(contentType, size));
}
