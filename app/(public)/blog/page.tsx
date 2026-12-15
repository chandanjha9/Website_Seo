import type { Metadata } from "next";
import { Suspense } from "react";
import { PageBanner } from "@/components/layout/PageBanner";
import { BlogListing } from "@/components/blog/BlogListing";

export const metadata: Metadata = {
  title: "SEO & Digital Marketing Blog",
  description: "Practical guides on SEO, AI search, local SEO and PPC from our specialists.",
  alternates: { canonical: "/blog" },
};

async function Listing({ searchParams }: { searchParams: PageProps<"/blog">["searchParams"] }) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" && sp.q.trim() ? sp.q.trim().slice(0, 100) : undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  return <BlogListing basePath="/blog" query={q ? { q, page } : { page }} />;
}

export default function BlogPage({ searchParams }: PageProps<"/blog">) {
  return (
    <>
      <PageBanner eyebrow="Resources" title="SEO & Marketing *Insights*" description="Guides, checklists and strategies to help your business grow in search." crumbs={[{ label: "Home", href: "/" }, { label: "Blog" }]} />
      <Suspense fallback={<BlogListing basePath="/blog" query={{ page: 1 }} />}>
        <Listing searchParams={searchParams} />
      </Suspense>
    </>
  );
}
