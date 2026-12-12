import { Link } from "@tanstack/react-router";
import { type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { BrandMark } from "@/components/viralclip/viralclip-shared";
import { type BlogPost } from "@/lib/blog-posts";

export function BlogLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link aria-label="ViralClip home" to="/"><BrandMark /></Link>
          <nav aria-label="Blog navigation" className="flex items-center gap-4 sm:gap-6">
            <Link className="text-sm font-semibold text-foreground hover:text-primary" to="/blog">Blog</Link>
            <Button asChild size="sm" variant="outline"><Link to="/account">Dashboard</Link></Button>
          </nav>
        </div>
      </header>
      {children}
      <footer className="border-t border-border bg-surface-deep">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-5 px-5 py-7 sm:px-8">
          <Link aria-label="ViralClip home" to="/"><BrandMark /></Link>
          <Link className="text-sm text-muted-foreground hover:text-foreground" to="/blog">All creator guides</Link>
        </div>
      </footer>
    </div>
  );
}

export function BlogTags({ tags }: { tags: string[] }) {
  return (
    <ul aria-label="Topics" className="flex flex-wrap gap-2">
      {tags.map((tag) => (
        <li key={tag} className="rounded-full border border-border bg-background/65 px-3 py-1 text-xs text-muted-foreground">
          {tag}
        </li>
      ))}
    </ul>
  );
}

export function BlogPostCard({ post, featured = false }: { post: BlogPost; featured?: boolean }) {
  return (
    <article className={`group grid overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-primary/60 ${featured ? "sm:grid-cols-[1.08fr_1fr]" : "content-start"}`}>
      <Link
        aria-hidden="true"
        className={`relative block overflow-hidden bg-muted ${featured ? "aspect-[16/9] sm:aspect-auto sm:min-h-80" : "aspect-[16/9]"}`}
        params={{ slug: post.slug }}
        tabIndex={-1}
        to="/blog/$slug"
      >
        <img
          alt=""
          className="absolute inset-0 size-full object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
          loading={featured ? "eager" : "lazy"}
          src={post.image}
          style={{ objectPosition: post.imagePosition }}
        />
      </Link>
      <div className={`flex flex-col items-start gap-4 p-5 ${featured ? "justify-center sm:p-8 lg:p-10" : "sm:p-6"}`}>
        <p className="text-sm font-bold text-primary">{post.category}</p>
        <h2 className={`font-display font-extrabold tracking-tight ${featured ? "text-2xl sm:text-4xl" : "text-xl"}`}>
          <Link className="rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-primary" params={{ slug: post.slug }} to="/blog/$slug">
            {post.title}
          </Link>
        </h2>
        <p className="leading-relaxed text-muted-foreground">{post.description}</p>
        <BlogTags tags={post.tags.slice(0, 3)} />
      </div>
    </article>
  );
}
