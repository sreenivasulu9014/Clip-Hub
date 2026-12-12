import { createFileRoute } from "@tanstack/react-router";
import { endGoogleSignIn, getGoogleSignIn } from "@/lib/google-auth.server";

export const Route = createFileRoute("/auth/google/session")({
  server: {
    handlers: {
      GET: ({ request }) => getGoogleSignIn(request),
      POST: ({ request }) => endGoogleSignIn(request),
    },
  },
});
