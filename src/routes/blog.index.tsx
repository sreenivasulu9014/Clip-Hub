import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Search } from "lucide-react";

import { BlogLayout, BlogPostCard } from "@/components/viralclip/viralclip-blog";
import { blogPosts } from "@/lib/blog-posts";
import { pageSeo } from "@/lib/site-seo";

const categories = ["All guides", ...new Set(blogPosts.map((post) => post.category))];

export const Route = createFileRoute("/blog/")({
  head: () => pageSeo({
    title: "Short-Form Video Guides for Shorts & Reels | ViralClip Blog",
    description: "Practical creator guides for YouTube Shorts, Instagram Reels, viral clip editing, Telugu subtitles, and video titles, keywords, and tags.",
    path: "/blog",
    image: blogPosts[0].image,
    imageAlt: blogPosts[0].imageAlt,
  }),
  component: BlogIndex,
});

function BlogIndex() {
  const [category, setCategory] = useState("All guides");
  const [search, setSearch] = useState("");
  const terms = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const results = blogPosts.filter((post) => {
    const searchable = [post.title, post.description, post.category, ...post.tags].join(" ").toLowerCase();
    return (category === "All guides" || post.category === category)
      && terms.every((term) => searchable.includes(term));
  });
  const showFeatured = category === "All guides" && terms.length === 0;

  return (
    <BlogLayout>
      <main className="mx-auto max-w-6xl px-5 pb-16 sm:px-8 sm:pb-24">
        <section className="relative isolate py-12 sm:py-16" aria-labelledby="blog-title">
          <div aria-hidden="true" className="ambient-light absolute inset-0 -z-10 opacity-45" />
          <p className="text-sm font-bold text-primary">ViralClip blog</p>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight sm:text-6xl" id="blog-title">
            Short-form video <span className="gradient-text">guides</span>
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Learn to find strong highlights, edit captions, and prepare clips for YouTube Shorts and Instagram Reels.
          </p>
        </section>
        <div className="mb-6 space-y-4">
          <label className="grid max-w-md gap-2 text-sm font-semibold">
            Search guides
            <span className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 focus-within:border-primary">
              <Search aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <input
                className="w-full bg-transparent py-3 text-base font-normal outline-none"
                onChange={(event) => setSearch(event.currentTarget.value)}
                placeholder="Try Telugu captions or video SEO"
                type="search"
                value={search}
              />
            </span>
          </label>
          <div aria-label="Filter by topic" className="flex flex-wrap gap-2" role="group">
            {categories.map((topic) => (
              <button
                aria-pressed={category === topic}
                className="rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground aria-pressed:border-primary/50 aria-pressed:bg-primary/10 aria-pressed:text-foreground"
                key={topic}
                onClick={() => setCategory(topic)}
                type="button"
              >
                {topic}
              </button>
            ))}
          </div>
          <p aria-live="polite" className="text-sm text-muted-foreground">{results.length} {results.length === 1 ? "guide" : "guides"}</p>
        </div>
        {showFeatured && <BlogPostCard featured post={blogPosts[0]} />}
        <div className={`grid gap-5 sm:grid-cols-2 lg:grid-cols-3 ${showFeatured ? "mt-5" : ""}`}>
          {(showFeatured ? results.slice(1) : results).map((post) => <BlogPostCard key={post.slug} post={post} />)}
        </div>
        {results.length === 0 && (
          <div className="rounded-2xl border border-border bg-card p-6">
            <h2 className="text-lg font-bold">No matching guides</h2>
            <p className="mt-2 text-muted-foreground">Try a different keyword or select All guides.</p>
          </div>
        )}
      </main>
    </BlogLayout>
  );
}
