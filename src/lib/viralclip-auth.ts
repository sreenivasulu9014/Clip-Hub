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
  refresh_token?: string;
  expires_at?: number;
  user: AuthUser;
  provider: AuthProvider;
};

const sessionKey = "viralclip-auth-session";
const pendingProviderKey = "viralclip-auth-provider";
const authEvent = "viralclip:auth-session";
let memorySession: AuthSession | null | undefined;

function supabaseConfig() {
  const url = import.meta.env["VITE_SUPABASE_URL"]?.trim().replace(/\/$/, "");
  const anonKey = import.meta.env["VITE_SUPABASE_ANON_KEY"]?.trim();
  return url && anonKey ? { url, anonKey } : null;
}

export function hasHostedAuth() {
  return supabaseConfig() !== null;
}

function readSession(): AuthSession | null {
  if (memorySession !== undefined) return memorySession;
  try {
    const raw = window.sessionStorage.getItem(sessionKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed.access_token || !parsed.user?.id) return null;
    if (parsed.expires_at && parsed.expires_at * 1000 < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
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

export function startHostedAuth(provider: AuthProvider) {
  const config = supabaseConfig();
  if (!config) return false;
  const redirectTo = `${window.location.origin}/account`;
  try { window.sessionStorage.setItem(pendingProviderKey, provider); } catch { /* continue with redirect */ }
  const url = new URL(`${config.url}/auth/v1/authorize`);
  url.searchParams.set("provider", provider);
  url.searchParams.set("redirect_to", redirectTo);
  url.searchParams.set("response_type", "token");
  url.searchParams.set("flow_type", "implicit");
  window.location.assign(url.toString());
  return true;
}

export async function completeHostedAuth() {
  const config = supabaseConfig();
  if (!config || typeof window === "undefined") return null;
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const accessToken = hash.get("access_token");
  if (!accessToken) return null;
  const provider = hash.get("provider") === "github" || window.sessionStorage.getItem(pendingProviderKey) === "github" ? "github" : "google";
  try {
    const response = await fetch(`${config.url}/auth/v1/user`, {
      headers: { apikey: config.anonKey, Authorization: `Bearer ${accessToken}` },
    });
    if (!response.ok) throw new Error("The hosted auth service did not return a user profile.");
    const user = (await response.json()) as AuthUser;
    const expiresIn = Number(hash.get("expires_in") ?? 3600);
    const refreshToken = hash.get("refresh_token");
    writeSession({
      access_token: accessToken,
      ...(refreshToken ? { refresh_token: refreshToken } : {}),
      expires_at: Math.floor(Date.now() / 1000) + expiresIn,
      user,
      provider,
    });
    window.sessionStorage.removeItem(pendingProviderKey);
    window.history.replaceState({}, document.title, `${window.location.pathname}${window.location.search}`);
    return readSession();
  } catch {
    writeSession(null);
    return null;
  }
}

export function signOutHosted() {
  writeSession(null);
}
