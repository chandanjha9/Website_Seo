import { requirePage } from "@/lib/auth/dal";
import { serverClient } from "@/lib/supabase/server";
import { PageHeader, EmptyState } from "@/components/admin/ui";
import { MediaGrid, MediaUploader } from "./MediaClient";

export const metadata = { title: "Media Library" };

export default async function MediaPage() {
  await requirePage("media.manage");
  const db = await serverClient();
  const { data } = await db.from("media_assets").select("id, url, alt_text, mime_type, size_bytes, width, height, folder, created_at").order("created_at", { ascending: false }).limit(200);
  return (
    <>
      <PageHeader title="Media Library" description="Upload and manage images used across the website. PNG, JPEG, WebP, AVIF, GIF · max 5 MB." actions={<MediaUploader />} />
      {(data ?? []).length === 0 ? <EmptyState title="No images yet" text="Upload banners, logos and blog images here." /> : <MediaGrid items={data!} />}
    </>
  );
}
