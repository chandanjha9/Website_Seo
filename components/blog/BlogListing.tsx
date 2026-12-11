import Link from "next/link";
import { Search } from "lucide-react";
import { getCategories, getPosts, getTags, type PostQuery } from "@/lib/content/repository";
import { PostCard } from "./PostCard";
import { cn } from "@/lib/utils";

/** Shared listing used by /blog, /blog/category/[slug] and /blog/tag/[slug]. */
export async function BlogListing({
  query,
  basePath,
}: {
  query: PostQuery;
  basePath: string;
}) {
  const [result, categories, tags] = await Promise.all([getPosts({ perPage: 9, ...query }), getCategories(), getTags()]);
  const pageHref = (n: number) => {
    const sp = new URLSearchParams();
    if (query.q) sp.set("q", query.q);
    if (n > 1) sp.set("page", String(n));
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  return (
    <div className="container-site grid gap-10 py-14 lg:grid-cols-[1fr_300px]">
      <div>
        {query.q && (
          <p className="mb-6 text-muted">
            {result.total} result{result.total === 1 ? "" : "s"} for <strong className="text-ink">“{query.q}”</strong> ·{" "}
            <Link href={basePath} className="text-primary-dark underline">Clear search</Link>
          </p>
        )}
        {result.items.length === 0 ? (
          <div className="rounded-[var(--radius-card)] border border-dashed border-line p-12 text-center text-muted">No articles found.</div>
        ) : (
          <div data-stagger className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {result.items.map((p) => (
              <PostCard key={p.id} post={p} category={categories.find((c) => c.id === p.categoryId)} />
            ))}
          </div>
        )}
        {result.totalPages > 1 && (
          <nav aria-label="Pagination" className="mt-12 flex justify-center gap-2">
            {Array.from({ length: result.totalPages }, (_, i) => i + 1).map((n) => (
              <Link
                key={n}
                href={pageHref(n)}
                aria-current={n === result.page ? "page" : undefined}
                className={cn("grid size-10 place-items-center rounded-lg border font-medium", n === result.page ? "border-primary bg-primary text-white" : "border-line hover:border-primary")}
              >
                {n}
              </Link>
            ))}
          </nav>
        )}
      </div>

      <aside className="space-y-8">
        <form action="/blog" role="search" className="relative">
          <label htmlFor="blog-q" className="sr-only">Search articles</label>
          <input id="blog-q" name="q" defaultValue={query.q} placeholder="Search articles…" className="input pr-11" />
          <button type="submit" aria-label="Search" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-primary-dark hover:bg-primary-soft">
            <Search className="size-5" />
          </button>
        </form>
        <div>
          <h2 className="mb-3 text-base">Categories</h2>
          <ul className="space-y-1">
            {categories.map((c) => (
              <li key={c.id}>
                <Link href={`/blog/category/${c.slug}`} className={cn("block rounded-lg px-3 py-2 text-[0.94rem] hover:bg-primary-soft", query.category === c.slug && "bg-primary-soft font-semibold text-primary-dark")}>
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="mb-3 text-base">Tags</h2>
          <ul className="flex flex-wrap gap-2">
            {tags.map((t) => (
              <li key={t.id}>
                <Link href={`/blog/tag/${t.slug}`} className={cn("block rounded-full border px-3 py-1 text-sm hover:border-primary hover:text-primary-dark", query.tag === t.slug ? "border-primary bg-primary-soft text-primary-dark" : "border-line")}>
                  {t.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-[var(--radius-card)] bg-primary-dark p-6 text-white">
          <h2 className="text-lg text-white">Want a free SEO audit?</h2>
          <p className="mt-2 text-sm text-white/80">Get a personalised report on what&apos;s holding your rankings back.</p>
          <Link href="/free-consultation" className="mt-4 inline-block rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold hover:bg-accent-hover">Get my audit</Link>
        </div>
      </aside>
    </div>
  );
}
