import { NextResponse, type NextRequest } from "next/server";
import sharp from "sharp";
import type { ErrorCode } from "@/lib/action-result";
import { authorize } from "@/lib/auth";
import { MAX_UPLOAD_BYTES, MEDIA_BUCKET, UPLOAD_FOLDERS } from "@/lib/media";
import { createSessionClient } from "@/lib/supabase/server";

const reject = (error: ErrorCode, status: number) => NextResponse.json({ error }, { status });

/**
 * Stores an image and returns its path. The file is decoded and re-encoded to
 * WebP, so the declared type is never trusted and metadata or embedded payloads
 * do not survive. The upload runs as the user; storage policies require ADMIN.
 */
export async function POST(request: NextRequest) {
  if (request.headers.get("sec-fetch-site") && request.headers.get("sec-fetch-site") !== "same-origin") return reject("FORBIDDEN", 403);
  if (!(await authorize("ADMIN"))) return reject("FORBIDDEN", 403);
  if (Number(request.headers.get("content-length") ?? 0) > MAX_UPLOAD_BYTES + 10_000) return reject("UPLOAD_SIZE", 413);

  const form = await request.formData().catch(() => null);
  const file = form?.get("file"), folder = UPLOAD_FOLDERS.find((f) => f === form?.get("folder"));
  if (!(file instanceof File) || !folder) return reject("VALIDATION", 400);
  if (file.size > MAX_UPLOAD_BYTES) return reject("UPLOAD_SIZE", 413);

  let output: Buffer;
  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 50_000_000 });
    const { format } = await image.metadata();
    if (!["jpeg", "png", "webp"].includes(format ?? "")) return reject("UPLOAD_TYPE", 415);
    output = await image.rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toBuffer();
  } catch {
    return reject("UPLOAD_TYPE", 415);
  }

  const path = `${folder}/${crypto.randomUUID()}.webp`;
  const { error } = await (await createSessionClient()).storage.from(MEDIA_BUCKET)
    .upload(path, output, { contentType: "image/webp", cacheControl: "31536000" });
  if (error) {
    console.error("Image upload failed:", error.message);
    return reject("UNKNOWN", 502);
  }
  return NextResponse.json({ path });
}
