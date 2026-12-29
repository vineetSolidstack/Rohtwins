import { randomUUID } from "node:crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// Any S3-compatible storage: Cloudflare R2, AWS S3, Backblaze B2 and others.

export const VIDEO_TYPES: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
};
export const MAX_VIDEO_BYTES = 500 * 1024 * 1024;

const env = () => ({
  endpoint: process.env.S3_ENDPOINT,
  region: process.env.S3_REGION || "auto",
  bucket: process.env.S3_BUCKET,
  accessKeyId: process.env.S3_ACCESS_KEY_ID,
  secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
  publicUrl: process.env.S3_PUBLIC_URL?.replace(/\/+$/, ""),
});

export function hasStorage() {
  const e = env();
  return Boolean(e.bucket && e.accessKeyId && e.secretAccessKey && e.publicUrl);
}

/** A short-lived link the browser uploads one video to, and the address it will play from. */
export async function createVideoUpload(contentType: string, size: number) {
  const e = env();
  const client = new S3Client({
    region: e.region,
    endpoint: e.endpoint,
    forcePathStyle: Boolean(e.endpoint),
    credentials: { accessKeyId: e.accessKeyId!, secretAccessKey: e.secretAccessKey! },
    // Keep the signed link free of extra checksum headers a browser upload cannot send.
    requestChecksumCalculation: "WHEN_REQUIRED",
  });
  const key = `videos/${randomUUID()}.${VIDEO_TYPES[contentType]}`;
  const uploadUrl = await getSignedUrl(
    client,
    new PutObjectCommand({ Bucket: e.bucket, Key: key, ContentType: contentType, ContentLength: size }),
    { expiresIn: 600 },
  );
  return { uploadUrl, publicUrl: `${e.publicUrl}/${key}` };
}
