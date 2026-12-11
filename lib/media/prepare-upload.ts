/**
 * Browser-side checks before an image is sent to the uploadMedia server action.
 *
 * - Rejects unsupported types and files over MAX_UPLOAD_BYTES with a clear message
 *   (instead of the request failing on the server's body limit and breaking the page).
 * - Large photos (over COMPRESS_OVER_BYTES or wider than MAX_EDGE px) are resized
 *   and re-encoded as WebP so pages stay fast. GIFs are left as-is (animation).
 */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const ACCEPTED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/avif", "image/gif"];
export const ACCEPT_ATTR = ACCEPTED_IMAGE_TYPES.join(",");
const COMPRESS_OVER_BYTES = 800 * 1024;
const MAX_EDGE = 2400;
/** Files larger than this are refused outright: decoding them could freeze the tab. */
const HARD_LIMIT_BYTES = 25 * 1024 * 1024;

export type Prepared = { ok: true; file: File; note?: string } | { ok: false; error: string };

const mb = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`;

export async function prepareImageUpload(file: File): Promise<Prepared> {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
    return { ok: false, error: `"${file.name}" is not supported. Use PNG, JPG, WebP, AVIF or GIF.` };
  }
  if (file.size > HARD_LIMIT_BYTES) {
    return { ok: false, error: `"${file.name}" is ${mb(file.size)}. Maximum allowed is 5 MB — please resize or compress it first.` };
  }
  if (file.type === "image/gif") {
    return file.size > MAX_UPLOAD_BYTES
      ? { ok: false, error: `"${file.name}" is ${mb(file.size)}. GIFs must be 5 MB or smaller.` }
      : { ok: true, file };
  }

  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return { ok: false, error: `"${file.name}" could not be read as an image.` };
  }
  try {
    const { width, height } = bitmap;
    const needsResize = Math.max(width, height) > MAX_EDGE;
    if (!needsResize && file.size <= COMPRESS_OVER_BYTES) return { ok: true, file };

    const scale = needsResize ? MAX_EDGE / Math.max(width, height) : 1;
    const w = Math.round(width * scale);
    const h = Math.round(height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file.size <= MAX_UPLOAD_BYTES ? { ok: true, file } : { ok: false, error: tooBig(file) };
    ctx.drawImage(bitmap, 0, 0, w, h);

    let blob: Blob | null = null;
    for (const q of [0.85, 0.75, 0.6]) {
      blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", q));
      if (blob && blob.size <= COMPRESS_OVER_BYTES * 1.5) break;
    }
    // Keep the original when re-encoding doesn't help (or the browser can't encode WebP).
    if (!blob || blob.type !== "image/webp" || blob.size >= file.size) {
      return file.size <= MAX_UPLOAD_BYTES ? { ok: true, file } : { ok: false, error: tooBig(file) };
    }
    if (blob.size > MAX_UPLOAD_BYTES) return { ok: false, error: tooBig(file) };
    const name = file.name.replace(/\.[^.]+$/, "") + ".webp";
    return {
      ok: true,
      file: new File([blob], name, { type: "image/webp" }),
      note: `Optimised ${mb(file.size)} → ${(blob.size / 1024).toFixed(0)} KB${needsResize ? ` (${w}×${h})` : ""}`,
    };
  } finally {
    bitmap.close();
  }
}

function tooBig(file: File) {
  return `"${file.name}" is ${mb(file.size)}. Maximum allowed is 5 MB — please compress it and try again.`;
}
