/**
 * One-off content update: uploads images to the Media Library (WebP) and places them where they fit:
 * the intro text block of a page (image beside the text), the page banner background and the page's
 * social-share image; a blog post's featured image; the homepage share image. Re-running replaces
 * the images it set. Everything stays editable in the admin.
 * Run: node --env-file=.env.local scripts/place-site-images.mjs <images-dir>
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { createClient } from "@supabase/supabase-js";

const dir = process.argv[2];
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

const IMAGES = {
  "24.jpg": "SEO mind map with keyword research, link building, page content and traffic monitoring",
  "25.jpg": "Website analytics overview dashboard with visitor charts",
  "26.jpg": "AI search bar with a chatbot icon",
  "27.jpg": "Online ads and campaign analytics on a laptop and phone",
  "28.jpg": "Digital marketing ideas sketched on a chalkboard",
  "29.jpg": "Magnifying glass over a search engine search bar",
  "30.jpg": "Digital marketing note with a target and marker pens",
  "31.jpg": "SEO text with an AI chat search bar",
};
const PAGES = {
  "services/seo": "24.jpg",
  "services/technical-seo": "25.jpg",
  "services/ai-seo": "26.jpg",
  "services/ppc": "27.jpg",
  "packages/ppc-packages": "27.jpg",
  "services/content-marketing": "28.jpg",
  "packages/seo-packages": "29.jpg",
  "services/social-media": "30.jpg",
};
const BLOGS = { "google-ads-budgeting-small-business": "27.jpg" };
const HOME_SHARE = "31.jpg";

const uploaded = {};
async function upload(file) {
  if (uploaded[file]) return uploaded[file];
  const out = await sharp(readFileSync(path.join(dir, file))).resize({ width: 1400, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
  const key = `content/${path.parse(file).name}-${Date.now().toString(36)}.webp`;
  const up = await db.storage.from("media").upload(key, out.data, { contentType: "image/webp", cacheControl: "31536000", upsert: false });
  if (up.error) throw up.error;
  const url = db.storage.from("media").getPublicUrl(key).data.publicUrl;
  await db.from("media_assets").insert({ path: key, url, mime_type: "image/webp", size_bytes: out.data.length, width: out.info.width, height: out.info.height, folder: "content", alt_text: IMAGES[file] });
  return (uploaded[file] = { url, alt: IMAGES[file], width: out.info.width, height: out.info.height });
}

for (const [slug, file] of Object.entries(PAGES)) {
  const img = await upload(file);
  const { data: page } = await db.from("pages").select("id, banner, draft").eq("slug", slug).single();
  const { data: intro } = await db.from("page_sections").select("id, data").eq("page_id", page.id).eq("type", "rich_text").order("sort_order").limit(1).maybeSingle();
  if (intro) await db.from("page_sections").update({ data: { ...intro.data, image: img, imagePosition: "right" } }).eq("id", intro.id);
  await db.from("pages").update({ banner: { ...(page.banner ?? {}), image: img }, og_image: img.url }).eq("id", page.id);
  if (page.draft?.sections) {
    const first = page.draft.sections.find((s) => s.type === "rich_text");
    if (first) first.data = { ...first.data, image: img, imagePosition: "right" };
    page.draft.banner = { ...(page.draft.banner ?? {}), image: img };
    page.draft.og_image = img.url;
    await db.from("pages").update({ draft: page.draft }).eq("id", page.id);
  }
  console.log(`/${slug}: ${intro ? "intro image + " : ""}banner + share image (${file})`);
}
for (const [slug, file] of Object.entries(BLOGS)) {
  const img = await upload(file);
  const u = await db.from("blogs").update({ featured_image: img }).eq("slug", slug).select("slug");
  console.log(`blog ${slug}:`, u.error?.message ?? (u.data.length ? `featured image (${file})` : "not found"));
}
{
  const img = await upload(HOME_SHARE);
  const u = await db.from("pages").update({ og_image: img.url }).eq("slug", "");
  console.log("homepage share image:", u.error?.message ?? HOME_SHARE);
}
console.log("uploaded:", Object.entries(uploaded).map(([f, i]) => `${f} ${i.width}×${i.height}`).join(", "));
