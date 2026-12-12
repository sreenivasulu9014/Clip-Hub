import { createFileRoute } from "@tanstack/react-router";

import { ViralClipAccount } from "@/components/viralclip/viralclip-account";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { name: "robots", content: "noindex" },
      { title: "ViralClip — Sign in" },
      { name: "description", content: "Sign in to the ViralClip creator dashboard with Google, GitHub, or a local demo account." },
      { property: "og:title", content: "ViralClip — Sign in" },
      { property: "og:description", content: "Sign in to create clips, review projects, and open the ViralClip workbench." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ViralClipAccount,
});
