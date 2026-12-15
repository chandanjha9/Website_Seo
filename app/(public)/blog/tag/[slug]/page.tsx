import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageBanner } from "@/components/layout/PageBanner";
import { BlogListing } from "@/components/blog/BlogListing";
import { getTags } from "@/lib/content/repository";

export async function generateStaticParams() {
  return (await getTags()).map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/blog/tag/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const tag = (await getTags()).find((t) => t.slug === slug);
  if (!tag) return { title: "Tag not found", robots: { index: false } };
  return { title: `Articles tagged “${tag.name}”`, alternates: { canonical: `/blog/tag/${slug}` }, robots: { index: false, follow: true } };
}

export default async function TagPage({ params }: PageProps<"/blog/tag/[slug]">) {
  const { slug } = await params;
  const tag = (await getTags()).find((t) => t.slug === slug);
  if (!tag) notFound();
  return (
    <>
      <PageBanner eyebrow="Tag" title={tag.name} crumbs={[{ label: "Home", href: "/" }, { label: "Blog", href: "/blog" }, { label: tag.name }]} />
      <BlogListing basePath={`/blog/tag/${slug}`} query={{ tag: slug }} />
    </>
  );
}
