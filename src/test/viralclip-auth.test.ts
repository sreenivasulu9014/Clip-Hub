import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { completeHostedAuth, signOutHosted } from "@/lib/viralclip-auth";

describe("ViralClip OAuth callback", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubEnv("VITE_SUPABASE_URL", "https://auth.example.com");
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "test-publishable-key");
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    window.history.replaceState(null, "", "/");
    window.sessionStorage.clear();
    signOutHosted();
    fetchMock.mockReset();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("exchanges a code using the verifier from the originating tab", async () => {
    window.history.replaceState(null, "", "/account?code=sample-code");
    window.sessionStorage.setItem("viralclip-auth-pkce", JSON.stringify({ provider: "google", verifier: "test-verifier" }));
    fetchMock.mockResolvedValue(new Response(JSON.stringify({
      access_token: "test-session",
      expires_in: 3600,
      user: { id: "creator-1" },
    })));

    await expect(completeHostedAuth()).resolves.toMatchObject({ provider: "google", user: { id: "creator-1" } });
    expect(fetchMock).toHaveBeenCalledWith("https://auth.example.com/auth/v1/token?grant_type=pkce", expect.objectContaining({
      method: "POST",
      body: JSON.stringify({ auth_code: "sample-code", code_verifier: "test-verifier" }),
    }));
    expect(window.location.search).toBe("");
    expect(window.sessionStorage.getItem("viralclip-auth-pkce")).toBeNull();
  });

  it("clears an unexpected token callback without creating a session", async () => {
    window.history.replaceState(null, "", "/account#access_token=unexpected-token");

    await expect(completeHostedAuth()).rejects.toThrow("Sign-in could not be completed");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(window.location.hash).toBe("");
    expect(window.sessionStorage.getItem("viralclip-auth-session")).toBeNull();
  });
});
