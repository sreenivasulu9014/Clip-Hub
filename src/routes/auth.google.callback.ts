import { createFileRoute } from "@tanstack/react-router";
import { finishGoogleSignIn } from "@/lib/google-auth.server";

export const Route = createFileRoute("/auth/google/callback")({
  server: { handlers: { GET: ({ request }) => finishGoogleSignIn(request) } },
});
