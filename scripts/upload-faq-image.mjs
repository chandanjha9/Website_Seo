/**
 * Uploads a local image as the homepage FAQ image: converts it to WebP, stores it in the public
 * "media" bucket, records it in the Media Library and sets it on the homepage FAQ section (+ draft).
 * Run: node --env-file=.env.local scripts/upload-faq-image.mjs <image-path> "<alt text>"
 */
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { createClient } from "@supabase/supabase-js";

const [file, alt = "Website on a laptop"] = process.argv.slice(2);
if (!file) throw new Error("Usage: upload-faq-image.mjs <image-path> [alt]");
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

const out = await sharp(readFileSync(file)).resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
const path = `content/faq-${Date.now().toString(36)}.webp`;
const up = await db.storage.from("media").upload(path, out.data, { contentType: "image/webp", cacheControl: "31536000", upsert: false });
if (up.error) throw up.error;
const url = db.storage.from("media").getPublicUrl(path).data.publicUrl;
const ins = await db.from("media_assets").insert({ path, url, mime_type: "image/webp", size_bytes: out.data.length, width: out.info.width, height: out.info.height, folder: "content", alt_text: alt });
if (ins.error) console.log("media library row:", ins.error.message);
console.log(`uploaded ${(out.data.length / 1024).toFixed(0)} KB, ${out.info.width}×${out.info.height}`);

const image = { url, alt, width: out.info.width, height: out.info.height };
const { data: home } = await db.from("pages").select("id, draft").eq("slug", "").single();
const { data: secs } = await db.from("page_sections").select("id, data").eq("page_id", home.id).eq("type", "faq");
for (const s of secs ?? []) console.log("live FAQ:", (await db.from("page_sections").update({ data: { ...s.data, image } }).eq("id", s.id)).error?.message ?? "image set");
if (home.draft?.sections?.some((s) => s.type === "faq")) {
  for (const s of home.draft.sections) if (s.type === "faq") s.data = { ...s.data, image };
  console.log("draft:", (await db.from("pages").update({ draft: home.draft }).eq("id", home.id)).error?.message ?? "updated");
}
