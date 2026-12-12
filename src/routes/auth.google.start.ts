import { createFileRoute } from "@tanstack/react-router";
import { beginGoogleSignIn } from "@/lib/google-auth.server";

export const Route = createFileRoute("/auth/google/start")({
  server: { handlers: { GET: ({ request }) => beginGoogleSignIn(request) } },
});
