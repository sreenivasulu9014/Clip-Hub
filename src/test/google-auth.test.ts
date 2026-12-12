// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { beginGoogleSignIn, endGoogleSignIn, finishGoogleSignIn } from "@/lib/google-auth.server";

const sessions = vi.hoisted(() => ({
  getCookie: vi.fn(),
  getSession: vi.fn(),
  clearSession: vi.fn(),
  updateSession: vi.fn(),
}));
vi.mock("@tanstack/react-start/server", () => sessions);

const origin = "http://127.0.0.1:5173";
const fetchMock = vi.fn<typeof fetch>();

describe("Direct Google sign-in", () => {
  beforeEach(() => {
    vi.stubEnv("GOOGLE_OAUTH_ORIGIN", origin);
    vi.stubEnv("GOOGLE_OAUTH_CLIENT_ID", "fixture-client-id");
    vi.stubEnv("GOOGLE_OAUTH_CLIENT_SECRET", "fixture-client-secret");
    vi.stubEnv("GOOGLE_SESSION_SECRET", "fixture-session-secret-32-characters");
    vi.stubGlobal("fetch", fetchMock);
    sessions.getCookie.mockReturnValue("sealed-flow");
    sessions.getSession.mockResolvedValue({ data: { state: "fixture-state", verifier: "fixture-verifier" } });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  });

  it("starts Google consent with a matching callback and a protected PKCE cookie", async () => {
    const response = await beginGoogleSignIn(new Request(`${origin}/auth/google/start`));
    const authorization = new URL(response.headers.get("Location") ?? "");
    expect(authorization.origin).toBe("https://accounts.google.com");
    expect(authorization.searchParams.get("redirect_uri")).toBe(`${origin}/auth/google/callback`);
    expect(authorization.searchParams.get("code_challenge_method")).toBe("S256");
    expect(sessions.updateSession).toHaveBeenCalledWith(
      expect.objectContaining({ sessionHeader: false, cookie: expect.objectContaining({ httpOnly: true, sameSite: "lax" }) }),
      expect.objectContaining({ state: authorization.searchParams.get("state"), verifier: expect.any(String) }),
    );
    expect(authorization.href).not.toContain("fixture-client-secret");
  });

  it("does not exchange a code when its browser state differs", async () => {
    const response = await finishGoogleSignIn(new Request(`${origin}/auth/google/callback?state=other&code=fixture-code`));
    expect(response.headers.get("Location")).toBe("/account?google=expired");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(sessions.updateSession).not.toHaveBeenCalled();
  });

  it("sends the verified user to the dashboard without saving provider tokens", async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json({ access_token: "fixture-access-token" }))
      .mockResolvedValueOnce(Response.json({ sub: "profile-1", email: "creator@example.com", email_verified: true, name: "Creator" }));

    const response = await finishGoogleSignIn(new Request(`${origin}/auth/google/callback?state=fixture-state&code=fixture-code`));
    expect(response.headers.get("Location")).toBe("/studio");
    expect(sessions.updateSession).toHaveBeenCalledWith(
      expect.objectContaining({ name: "viralclip-google-session" }),
      { user: { id: "profile-1", name: "Creator", email: "creator@example.com" } },
    );
  });

  it("rejects cross-origin sign-out", async () => {
    const response = await endGoogleSignIn(new Request(`${origin}/auth/google/session`, {
      method: "POST",
      headers: { Origin: "https://elsewhere.example" },
    }));
    expect(response.status).toBe(403);
    expect(sessions.clearSession).not.toHaveBeenCalled();
  });
});
