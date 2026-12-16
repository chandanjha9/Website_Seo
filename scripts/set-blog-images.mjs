/**
 * Uploads local images as blog featured images: converts each to WebP (max 1600px wide), stores it in
 * the public "media" bucket, records it in the Media Library and sets it on the post with that slug.
 * Run: node --env-file=.env.local scripts/set-blog-images.mjs <slug>=<image-path>=<alt text> [...]
 */
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { createClient } from "@supabase/supabase-js";

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
for (const arg of process.argv.slice(2)) {
  const [slug, file, alt] = arg.split("=");
  const out = await sharp(readFileSync(file)).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
  const path = `blog/${slug}-${Date.now().toString(36)}.webp`;
  const up = await db.storage.from("media").upload(path, out.data, { contentType: "image/webp", cacheControl: "31536000", upsert: false });
  if (up.error) throw up.error;
  const url = db.storage.from("media").getPublicUrl(path).data.publicUrl;
  await db.from("media_assets").insert({ path, url, mime_type: "image/webp", size_bytes: out.data.length, width: out.info.width, height: out.info.height, folder: "blog", alt_text: alt });
  const u = await db.from("blogs").update({ featured_image: { url, alt, width: out.info.width, height: out.info.height } }).eq("slug", slug).select("slug");
  console.log(slug, "→", u.error?.message ?? (u.data?.length ? `${(out.data.length / 1024).toFixed(0)} KB, ${out.info.width}×${out.info.height}` : "post not found"));
}
