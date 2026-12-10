import Link from "next/link";
import Image from "next/image";
import { Clock } from "lucide-react";
import type { BlogCategory, BlogPost } from "@/lib/content/types";
import { formatDate } from "@/lib/utils";

export function PostCard({ post, category }: { post: BlogPost; category?: BlogCategory }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-white shadow-[var(--shadow-card)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-card-hover)]">
      <Link href={`/blog/${post.slug}`} className="relative block aspect-[16/9] overflow-hidden bg-gradient-to-br from-primary-dark to-primary" tabIndex={-1}>
        {post.featuredImage ? (
          <Image src={post.featuredImage.url} alt={post.featuredImage.alt} fill sizes="(min-width:1024px) 33vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <span className="absolute inset-0 flex items-end p-5 text-lg font-semibold leading-snug text-white/95">{post.title}</span>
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
        <h3 className="mt-3 text-lg leading-snug">
          <Link href={`/blog/${post.slug}`} className="hover:text-primary-dark">{post.title}</Link>
        </h3>
        <p className="mt-2 line-clamp-3 flex-1 text-[0.93rem] text-muted">{post.excerpt}</p>
        <Link href={`/blog/${post.slug}`} className="mt-4 text-sm font-semibold text-accent">Read article<span className="sr-only">: {post.title}</span> →</Link>
      </div>
    </article>
  );
}
