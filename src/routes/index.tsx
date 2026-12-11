import { createFileRoute } from "@tanstack/react-router";
import { ViralClipSite } from "@/components/viralclip/viralclip-site";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ViralClip — One video. Endless viral moments." },
      { name: "description", content: "Turn podcasts, interviews, and long-form video into scroll-stopping short clips with ViralClip." },
      { property: "og:title", content: "ViralClip — One video. Endless viral moments." },
      { property: "og:description", content: "Preview a more focused way to turn long-form video into short-form moments." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <ViralClipSite />;
}
