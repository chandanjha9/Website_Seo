import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/PageSkeleton";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Clock } from "lucide-react";
import { getCategories, getPostBySlug, getPosts, getRelatedPosts, getSettings, getTags } from "@/lib/content/repository";
import { PageBanner } from "@/components/layout/PageBanner";
import { PostCard } from "@/components/blog/PostCard";
import { breadcrumbLd, jsonLd } from "@/lib/seo";
import { absoluteUrl, formatDate } from "@/lib/utils";

export async function generateStaticParams() {
  const { items } = await getPosts({ perPage: 1000 });
  return items.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return { title: "Article not found", robots: { index: false } };
  const title = post.seoTitle || post.title;
  const description = post.metaDescription || post.excerpt;
  return {
    title,
    description,
    alternates: { canonical: post.canonicalUrl || `/blog/${post.slug}` },
    openGraph: { type: "article", title, description, publishedTime: post.publishedAt, images: post.featuredImage ? [{ url: post.featuredImage.url }] : undefined },
  };
}

async function BlogPostPageContent({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) notFound();
  const [categories, tags, related, settings] = await Promise.all([getCategories(), getTags(), getRelatedPosts(post), getSettings()]);
  const category = categories.find((c) => c.id === post.categoryId);
  const postTags = tags.filter((t) => post.tagIds.includes(t.id));
  const crumbs = [{ label: "Home", href: "/" }, { label: "Blog", href: "/blog" }, { label: post.title }];
  const articleLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.metaDescription || post.excerpt,
    datePublished: post.publishedAt,
    author: { "@type": "Organization", name: post.author.name },
    publisher: { "@type": "Organization", name: settings.general.siteName },
    mainEntityOfPage: absoluteUrl(settings.general.siteUrl, `/blog/${post.slug}`),
    image: post.featuredImage?.url,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(articleLd)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(breadcrumbLd(settings.general.siteUrl, crumbs))} />
      <PageBanner eyebrow={category?.name} title={post.title} crumbs={crumbs} />
      <article className="container-site max-w-3xl py-12">
        <div className="mb-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line pb-6 text-sm text-muted">
          <span className="font-medium text-ink">{post.author.name}</span>
          <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
          <span className="flex items-center gap-1"><Clock className="size-4" aria-hidden="true" />{post.readingMinutes} min read</span>
        </div>
        {post.featuredImage && (
          <Image src={post.featuredImage.url} alt={post.featuredImage.alt} width={post.featuredImage.width ?? 1200} height={post.featuredImage.height ?? 630} priority className="mb-10 h-auto w-full rounded-[var(--radius-card)]" />
        )}
        {/* Admin-authored HTML, sanitised on save (Phase 4/5). */}
        <div className="prose-cms text-[1.05rem] leading-[1.8]" dangerouslySetInnerHTML={{ __html: post.contentHtml }} />
        {postTags.length > 0 && (
          <ul className="mt-10 flex flex-wrap gap-2 border-t border-line pt-6">
            {postTags.map((t) => (
              <li key={t.id}><Link href={`/blog/tag/${t.slug}`} className="rounded-full border border-line px-3 py-1 text-sm hover:border-primary hover:text-primary-dark">#{t.name}</Link></li>
            ))}
          </ul>
        )}
        <div className="mt-10 rounded-[var(--radius-card)] bg-primary-soft p-7 md:flex md:items-center md:justify-between md:gap-6">
          <div>
            <p className="text-lg font-semibold text-ink">Need help putting this into practice?</p>
            <p className="mt-1 text-sm text-muted">Our specialists can audit your site and build a plan for you.</p>
          </div>
          <Link href="/free-consultation" className="mt-4 inline-block shrink-0 rounded-lg bg-accent px-5 py-3 font-semibold text-white hover:bg-accent-hover md:mt-0">Get free consultation</Link>
        </div>
      </article>
      {related.length > 0 && (
        <section className="bg-surface py-14">
          <div className="container-site">
            <h2 className="mb-8 text-2xl">Related articles</h2>
            <div className="grid gap-6 md:grid-cols-3">
              {related.map((p) => <PostCard key={p.id} post={p} category={categories.find((c) => c.id === p.categoryId)} />)}
            </div>
          </div>
        </section>
      )}
    </>
  );
}

/** Request-dependent content sits behind Suspense so on-demand revalidation can rebuild the shell (Cache Components). */
export default function BlogPostPage(props: PageProps<"/blog/[slug]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <BlogPostPageContent {...props} />
    </Suspense>
  );
}
