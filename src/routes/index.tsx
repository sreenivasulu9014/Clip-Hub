import { createFileRoute } from "@tanstack/react-router";
import cover from "@/assets/viralclip-podcast-host.jpg";
import { ViralClipSite } from "@/components/viralclip/viralclip-site";
import { pageSeo } from "@/lib/site-seo";

export const Route = createFileRoute("/")({
  head: () => pageSeo({
    title: "Turn Long Videos into YouTube Shorts & Instagram Reels | ViralClip",
    description: "Turn podcasts, interviews, and long videos into captioned vertical clips. Explore ViralClip Studio and creator guides for YouTube Shorts and Instagram Reels.",
    path: "/",
    image: cover,
    imageAlt: "Podcast host recording a video in a studio",
  }),
  component: Index,
});

function Index() {
  return <ViralClipSite />;
}
