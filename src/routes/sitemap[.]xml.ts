import { createFileRoute } from "@tanstack/react-router";

import { blogPosts, blogPublished } from "@/lib/blog-posts";
import { siteOrigin } from "@/lib/site-seo";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: ({ request }) => {
        const origin = siteOrigin() ?? new URL(request.url).origin;
        const pages = [
          { path: "/" },
          { path: "/blog", modified: blogPublished },
          ...blogPosts.map(({ slug }) => ({ path: `/blog/${slug}`, modified: blogPublished })),
        ];
        const urls = pages.map(({ path, modified }) => {
          const location = new URL(path, origin).href.replaceAll("&", "&amp;");
          return `  <url><loc>${location}</loc>${modified ? `<lastmod>${modified}</lastmod>` : ""}</url>`;
        });
        return new Response([
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...urls,
          "</urlset>",
        ].join("\n"), {
          headers: { "Content-Type": "application/xml; charset=utf-8" },
        });
      },
    },
  },
});
