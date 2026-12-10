"use server";

import { randomUUID } from "node:crypto";
import { imageSize } from "image-size";
import { serverClient } from "@/lib/supabase/server";
import { check, runAction, type ActionResult } from "@/lib/admin/action";

const ALLOWED = new Set(["image/png", "image/jpeg", "image/webp", "image/avif", "image/gif"]); // SVG deliberately excluded (script risk)
const MAX = 5 * 1024 * 1024;

/** Uploads an image to the public `media` bucket and records it in media_assets. */
export async function uploadMedia(form: FormData): Promise<ActionResult<{ url: string; width?: number; height?: number }>> {
  return runAction("media.manage", async (staff) => {
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) throw new Error("Choose an image to upload.");
    if (!ALLOWED.has(file.type)) throw new Error("Only PNG, JPEG, WebP, AVIF or GIF images are allowed.");
    if (file.size > MAX) throw new Error("Image must be 5 MB or smaller.");
    const folder = String(form.get("folder") || "general").replace(/[^a-z0-9-]/gi, "").slice(0, 30) || "general";
    const bytes = new Uint8Array(await file.arrayBuffer());
    let dims: { width?: number; height?: number } = {};
    try {
      dims = imageSize(bytes);
    } catch {
      throw new Error("This file doesn't look like a valid image.");
    }
    const ext = file.type.split("/")[1].replace("jpeg", "jpg");
    const base = file.name.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "image";
    const path = `${folder}/${randomUUID().slice(0, 8)}-${base}.${ext}`;

    const db = await serverClient();
    check(await db.storage.from("media").upload(path, bytes, { contentType: file.type, cacheControl: "31536000", upsert: false }));
    const url = db.storage.from("media").getPublicUrl(path).data.publicUrl;
    check(
      await db.from("media_assets").insert({
        path, url, mime_type: file.type, size_bytes: file.size, width: dims.width, height: dims.height, folder,
        alt_text: base.replace(/-/g, " "), uploaded_by: staff.id,
      }),
    );
    return { message: "Image uploaded.", data: { url, width: dims.width, height: dims.height } };
  });
}

export async function updateMediaAlt(id: string, alt: string): Promise<ActionResult> {
  return runAction("media.manage", async () => {
    const db = await serverClient();
    check(await db.from("media_assets").update({ alt_text: alt.slice(0, 300) }).eq("id", id));
    return { message: "Alt text saved." };
  });
}

export async function deleteMedia(id: string): Promise<ActionResult> {
  return runAction("media.manage", async () => {
    const db = await serverClient();
    const asset = check(await db.from("media_assets").select("path").eq("id", id).single());
    check(await db.storage.from("media").remove([asset.path]));
    check(await db.from("media_assets").delete().eq("id", id));
    return { message: "Image deleted. Pages still using its URL will show a broken image until updated." };
  });
}
