import { useEffect, useState } from "react";

type GoogleSignIn = {
  enabled: boolean;
  user: { id: string; name: string; email: string } | null;
};

export function useGoogleSignIn() {
  const [signIn, setSignIn] = useState<GoogleSignIn | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/auth/google/session", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Google sign-in status unavailable.");
        const result = await response.json() as GoogleSignIn;
        if (!controller.signal.aborted) setSignIn(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setSignIn({ enabled: false, user: null });
      });
    return () => controller.abort();
  }, []);

  return signIn;
}

export async function signOutGoogle() {
  const response = await fetch("/auth/google/session", { method: "POST" });
  if (!response.ok) throw new Error("Google sign-out failed. Try again.");
}
