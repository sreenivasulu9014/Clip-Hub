import { useSyncExternalStore } from "react";

export type AuthProvider = "google" | "github";
export type AuthUser = {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
  app_metadata?: Record<string, unknown>;
};

export type AuthSession = {
  access_token: string;
  expires_at: number;
  user: AuthUser;
  provider: AuthProvider;
};

const sessionKey = "viralclip-auth-session";
const pendingAuthKey = "viralclip-auth-pkce";
const authEvent = "viralclip:auth-session";
let memorySession: AuthSession | null | undefined;
let pendingExchange: Promise<AuthSession | null> | undefined;

function supabaseConfig() {
  const configuredUrl = import.meta.env["VITE_SUPABASE_URL"]?.trim();
  const anonKey = import.meta.env["VITE_SUPABASE_ANON_KEY"]?.trim();
  if (!configuredUrl || !anonKey) return null;
  try {
    const url = new URL(configuredUrl);
    const loopback = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
    if (url.protocol !== "https:" && !(url.protocol === "http:" && loopback)) return null;
    return { url: url.origin, anonKey };
  } catch {
    return null;
  }
}

export function hasHostedAuth() {
  return supabaseConfig() !== null;
}

function readSession(): AuthSession | null {
  if (memorySession === undefined) {
    try {
      const raw = window.sessionStorage.getItem(sessionKey);
      const parsed = raw ? JSON.parse(raw) as AuthSession : null;
      memorySession = parsed?.access_token && parsed.user?.id ? parsed : null;
    } catch {
      memorySession = null;
    }
  }
  return memorySession && memorySession.expires_at * 1000 > Date.now() ? memorySession : null;
}

function notify() {
  window.dispatchEvent(new Event(authEvent));
}

function writeSession(session: AuthSession | null) {
  memorySession = session;
  try {
    if (session) window.sessionStorage.setItem(sessionKey, JSON.stringify(session));
    else window.sessionStorage.removeItem(sessionKey);
  } catch {
    // Private browsing can reject storage. The in-memory session still works.
  }
  notify();
}

function subscribe(listener: () => void) {
  window.addEventListener(authEvent, listener);
  return () => window.removeEventListener(authEvent, listener);
}

export function useHostedAuth() {
  return useSyncExternalStore(subscribe, readSession, () => null);
}

export function authDisplayName(session: AuthSession | null) {
  if (!session) return "Creator";
  const metadata = session.user.user_metadata ?? {};
  return String(metadata["full_name"] ?? metadata["name"] ?? session.user.email?.split("@")[0] ?? "Creator");
}

export function authAvatar(session: AuthSession | null) {
  if (!session) return undefined;
  const metadata = session.user.user_metadata ?? {};
  const avatar = metadata["avatar_url"] ?? metadata["picture"];
  return typeof avatar === "string" ? avatar : undefined;
}

function base64Url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export async function startHostedAuth(provider: AuthProvider) {
  const config = supabaseConfig();
  if (!config) throw new Error("Google and GitHub sign-in need a configured Supabase project.");
  if (!window.crypto?.subtle) throw new Error("Open ViralClip over HTTPS or localhost to sign in.");
  const verifier = base64Url(window.crypto.getRandomValues(new Uint8Array(32)));
  const digest = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const redirectTo = `${window.location.origin}/account`;
  window.sessionStorage.setItem(pendingAuthKey, JSON.stringify({ provider, verifier }));
  const url = new URL(`${config.url}/auth/v1/authorize`);
  url.searchParams.set("provider", provider);
  url.searchParams.set("redirect_to", redirectTo);
  url.searchParams.set("code_challenge", base64Url(new Uint8Array(digest)));
  url.searchParams.set("code_challenge_method", "s256");
  window.location.assign(url.toString());
}

export function completeHostedAuth(): Promise<AuthSession | null> {
  if (pendingExchange) return pendingExchange;
  const url = new URL(window.location.href);
  const fragment = new URLSearchParams(url.hash.slice(1));
  const code = url.searchParams.get("code");
  const authError = url.searchParams.has("error") || fragment.has("error");
  const legacyToken = fragment.has("access_token");
  if (!code && !authError && !legacyToken) return Promise.resolve(null);

  for (const key of ["code", "error", "error_code", "error_description"]) url.searchParams.delete(key);
  url.hash = "";
  window.history.replaceState(window.history.state, "", url);

  const exchange = async () => {
    const config = supabaseConfig();
    const raw = window.sessionStorage.getItem(pendingAuthKey);
    window.sessionStorage.removeItem(pendingAuthKey);
    const pending = raw ? JSON.parse(raw) as { provider: AuthProvider; verifier: string } : null;
    if (!config || !code || authError || !pending?.verifier ||
        (pending.provider !== "google" && pending.provider !== "github")) {
      throw new Error("Sign-in could not be completed. Start again from this tab.");
    }
    const response = await fetch(`${config.url}/auth/v1/token?grant_type=pkce`, {
      method: "POST",
      headers: { apikey: config.anonKey, "Content-Type": "application/json" },
      body: JSON.stringify({ auth_code: code, code_verifier: pending.verifier }),
    });
    if (!response.ok) throw new Error("The sign-in link expired or was already used. Try signing in again.");
    const result = await response.json() as Omit<AuthSession, "provider" | "expires_at"> & {
      expires_at?: number;
      expires_in?: number;
    };
    const now = Math.floor(Date.now() / 1000);
    const expiresAt = result.expires_at ?? (now + (result.expires_in ?? 0));
    if (!result.access_token || !result.user?.id || !Number.isFinite(expiresAt) || expiresAt <= now) {
      throw new Error("The sign-in service did not return a valid session.");
    }
    const session = {
      access_token: result.access_token,
      expires_at: expiresAt,
      user: result.user,
      provider: pending.provider,
    };
    writeSession(session);
    return session;
  };
  pendingExchange = exchange().finally(() => { pendingExchange = undefined; });
  return pendingExchange;
}

export function signOutHosted() {
  writeSession(null);
}
