import { createFileRoute } from "@tanstack/react-router";

import { ViralClipStudio } from "@/components/viralclip/viralclip-studio";

export const Route = createFileRoute("/studio")({
  head: () => ({
    meta: [
      { name: "robots", content: "noindex" },
      { title: "ViralClip Studio — Interactive preview" },
      { name: "description", content: "Explore the ViralClip video editing workspace with sample projects and an interactive editor preview." },
      { property: "og:title", content: "ViralClip Studio — Interactive preview" },
      { property: "og:description", content: "Explore a demo workspace for turning long videos into short-form clips." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ViralClipStudio,
});
