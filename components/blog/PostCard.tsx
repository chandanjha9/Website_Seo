import Link from "next/link";
import Image from "next/image";
import { Clock } from "lucide-react";
import type { BlogCategory, BlogPost } from "@/lib/content/types";
import { formatDate } from "@/lib/utils";

export function PostCard({ post, category }: { post: BlogPost; category?: BlogCategory }) {
  return (
    <article className="pcard group flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-white shadow-[var(--shadow-card)]">
      <Link href={`/blog/${post.slug}`} className="relative block aspect-[16/9] overflow-hidden bg-gradient-to-br from-primary-dark to-primary" tabIndex={-1}>
        {post.featuredImage ? (
          <Image src={post.featuredImage.url} alt={post.featuredImage.alt} fill sizes="(min-width:1024px) 33vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          // No image: branded artwork instead of repeating the title (it is right below).
          <span aria-hidden="true" className="absolute inset-0 overflow-hidden bg-[radial-gradient(90%_80%_at_100%_0%,color-mix(in_srgb,var(--color-accent)_45%,transparent),transparent_60%),linear-gradient(135deg,var(--color-primary-dark),var(--color-primary))]">
            <span className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgb(255_255_255/0.14)_1px,transparent_0)] [background-size:18px_18px]" />
            <span className="absolute -bottom-10 -right-6 size-44 rounded-full border-[18px] border-white/10 transition-transform duration-700 group-hover:scale-110" />
            <span className="absolute -left-8 top-6 size-24 rounded-full border-[10px] border-white/10" />
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center gap-3 text-xs text-muted">
          {category && (
            <Link href={`/blog/category/${category.slug}`} className="rounded-full bg-primary-soft px-2.5 py-1 font-semibold text-primary-dark hover:bg-primary hover:text-white">
              {category.name}
            </Link>
          )}
          <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
          <span className="flex items-center gap-1"><Clock className="size-3.5" aria-hidden="true" />{post.readingMinutes} min</span>
        </div>
        <h3 className="mt-3 line-clamp-2 min-h-[2.75em] text-lg leading-snug">
          <Link href={`/blog/${post.slug}`} className="hover:text-primary-dark">{post.title}</Link>
        </h3>
        <p className="mt-2 line-clamp-3 flex-1 text-[0.93rem] text-muted">{post.excerpt}</p>
        <Link href={`/blog/${post.slug}`} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-accent transition-all group-hover:gap-2.5">Read article<span className="sr-only">: {post.title}</span> <span aria-hidden="true">→</span></Link>
      </div>
    </article>
  );
}
