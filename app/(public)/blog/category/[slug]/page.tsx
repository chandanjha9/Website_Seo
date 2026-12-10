import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageBanner } from "@/components/layout/PageBanner";
import { BlogListing } from "@/components/blog/BlogListing";
import { getCategories } from "@/lib/content/repository";

export async function generateStaticParams() {
  return (await getCategories()).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/blog/category/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const cat = (await getCategories()).find((c) => c.slug === slug);
  if (!cat) return { title: "Category not found", robots: { index: false } };
  return { title: `${cat.name} Articles`, description: cat.description, alternates: { canonical: `/blog/category/${slug}` } };
}

export default async function CategoryPage({ params }: PageProps<"/blog/category/[slug]">) {
  const { slug } = await params;
  const cat = (await getCategories()).find((c) => c.slug === slug);
  if (!cat) notFound();
  return (
    <>
      <PageBanner eyebrow="Category" title={cat.name} description={cat.description} crumbs={[{ label: "Home", href: "/" }, { label: "Blog", href: "/blog" }, { label: cat.name }]} />
      <BlogListing basePath={`/blog/category/${slug}`} query={{ category: slug }} />
    </>
  );
}
