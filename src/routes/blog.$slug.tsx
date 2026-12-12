import { Link, createFileRoute, notFound } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { BlogLayout, BlogPostCard, BlogTags } from "@/components/viralclip/viralclip-blog";
import { blogPosts, blogPublished } from "@/lib/blog-posts";
import { pageSeo, siteOrigin } from "@/lib/site-seo";

export const Route = createFileRoute("/blog/$slug")({
  loader: ({ params }) => {
    const post = blogPosts.find((entry) => entry.slug === params.slug);
    if (!post) throw notFound();
    return post;
  },
  head: ({ loaderData: post }) => {
    if (!post) return { meta: [{ title: "Guide not found | ViralClip" }, { name: "robots", content: "noindex" }] };
    const path = `/blog/${post.slug}`;
    const origin = siteOrigin();
    return pageSeo({
      title: `${post.title} | ViralClip Blog`,
      description: post.description,
      path,
      image: post.image,
      imageAlt: post.imageAlt,
      type: "article",
      structuredData: {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: post.title,
        description: post.description,
        image: origin ? new URL(post.image, origin).href : post.image,
        datePublished: blogPublished,
        articleSection: post.category,
        keywords: post.tags,
        author: { "@type": "Organization", name: "ViralClip" },
        ...(origin ? { mainEntityOfPage: new URL(path, origin).href } : {}),
      },
    });
  },
  component: BlogArticle,
});

function BlogArticle() {
  const post = Route.useLoaderData();
  const related = blogPosts
    .filter((entry) => entry.slug !== post.slug)
    .map((entry) => ({
      entry,
      overlap: entry.tags.filter((tag) => post.tags.includes(tag)).length,
    }))
    .sort((a, b) => b.overlap - a.overlap)
    .slice(0, 2);

  return (
    <BlogLayout>
      <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
        <article>
          <header className="mx-auto max-w-3xl">
            <nav aria-label="Breadcrumb" className="mb-7 flex items-center gap-2 text-sm text-muted-foreground">
              <Link className="underline underline-offset-4 hover:text-foreground" to="/">Home</Link>
              <span aria-hidden="true">/</span>
              <Link className="underline underline-offset-4 hover:text-foreground" to="/blog">Blog</Link>
              <span aria-hidden="true">/</span>
              <span>{post.category}</span>
            </nav>
            <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">{post.title}</h1>
            <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{post.description}</p>
            <p className="my-5 text-sm text-muted-foreground">ViralClip · <time dateTime={blogPublished}>December 12, 2026</time></p>
            <BlogTags tags={post.tags} />
          </header>
          <img
            alt={post.imageAlt}
            className="mx-auto my-8 aspect-[16/9] w-full max-w-4xl rounded-2xl border border-border bg-muted object-cover"
            src={post.image}
            style={{ objectPosition: post.imagePosition }}
          />
          <div className="mx-auto max-w-3xl space-y-8">
            {post.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="font-display text-2xl font-bold tracking-tight">{section.heading}</h2>
                {section.paragraphs.map((paragraph) => (
                  <p className="mt-3 text-base leading-8 text-muted-foreground" key={paragraph}>{paragraph}</p>
                ))}
              </section>
            ))}
            <section className="rounded-2xl border border-primary/25 bg-primary/5 p-5 sm:p-6">
              <h2 className="font-display text-xl font-bold">Before you publish</h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-base text-muted-foreground">
                {post.checklist.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </section>
            {post.reference && (
              <p className="text-sm text-muted-foreground">
                <a className="underline underline-offset-4 hover:text-foreground" href={post.reference.url}>
                  {post.reference.label}
                </a>
              </p>
            )}
            <Button asChild variant="viral"><Link to="/studio">Open ViralClip Studio</Link></Button>
          </div>
        </article>
        <section aria-labelledby="related-guides" className="mx-auto mt-14 max-w-4xl border-t border-border pt-8">
          <h2 className="mb-5 font-display text-2xl font-extrabold" id="related-guides">Related guides</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            {related.map(({ entry }) => <BlogPostCard key={entry.slug} post={entry} />)}
          </div>
        </section>
      </main>
    </BlogLayout>
  );
}
