import { clearSession, getCookie, getSession, updateSession } from "@tanstack/react-start/server";

const googleAuthorization = "https://accounts.google.com/o/oauth2/v2/auth";
const googleToken = "https://oauth2.googleapis.com/token";
const googleProfile = "https://openidconnect.googleapis.com/v1/userinfo";
const callbackPath = "/auth/google/callback";

type GoogleProfile = { id: string; name: string; email: string };

function googleConfig(request: Request) {
  const clientId = process.env["GOOGLE_OAUTH_CLIENT_ID"]?.trim();
  const clientSecret = process.env["GOOGLE_OAUTH_CLIENT_SECRET"]?.trim();
  const sessionSecret = process.env["GOOGLE_SESSION_SECRET"]?.trim();
  if (!clientId || !clientSecret || !sessionSecret || sessionSecret.length < 32) return null;

  const requestUrl = new URL(request.url);
  const configuredOrigin = process.env["GOOGLE_OAUTH_ORIGIN"]?.trim() || "http://127.0.0.1:5173";
  try {
    const url = new URL(configuredOrigin);
    const secure = url.protocol === "https:";
    const loopback = url.hostname === "127.0.0.1" || url.hostname === "localhost";
    if (!secure && !(url.protocol === "http:" && loopback)) return null;
    if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
    if (requestUrl.origin !== url.origin) return null;

    const session = {
      password: sessionSecret,
      sessionHeader: false as const,
      cookie: { path: "/", secure, httpOnly: true, sameSite: "lax" as const },
    };
    const prefix = secure ? "__Host-" : "";
    return {
      clientId,
      clientSecret,
      origin: url.origin,
      redirectUri: new URL(callbackPath, url.origin).href,
      flow: { ...session, name: `${prefix}viralclip-google-flow`, maxAge: 600 },
      login: { ...session, name: `${prefix}viralclip-google-session`, maxAge: 3600 },
    };
  } catch {
    return null;
  }
}

const privateHeaders = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex",
};

function redirectTo(location: string) {
  return new Response(null, { status: 303, headers: { ...privateHeaders, Location: location } });
}

function randomHex() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function beginGoogleSignIn(request: Request) {
  const config = googleConfig(request);
  if (!config) return redirectTo("/account?google=unavailable");

  const state = randomHex();
  const verifier = randomHex();
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const challenge = btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  await clearSession(config.flow);
  await updateSession(config.flow, { state, verifier });
  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  });
  return redirectTo(`${googleAuthorization}?${params}`);
}

export async function finishGoogleSignIn(request: Request) {
  const config = googleConfig(request);
  if (!config) return redirectTo("/account?google=unavailable");
  if (!getCookie(config.flow.name)) return redirectTo("/account?google=expired");
  const params = new URL(request.url).searchParams;
  const { data } = await getSession<{ state: string; verifier: string }>(config.flow);
  if (!data.state || params.get("state") !== data.state || !data.verifier) {
    return redirectTo("/account?google=expired");
  }
  await clearSession(config.flow);
  const issuer = params.get("iss");
  const code = params.get("code");
  if (params.has("error")) return redirectTo("/account?google=cancelled");
  if (!code || (issuer && issuer !== "https://accounts.google.com")) {
    return redirectTo("/account?google=failed");
  }

  try {
    const tokens = await fetch(googleToken, {
      method: "POST",
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: config.redirectUri,
        code_verifier: data.verifier,
      }),
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    if (!tokens.ok) return redirectTo("/account?google=failed");
    const token = await tokens.json() as { access_token?: unknown };
    if (typeof token.access_token !== "string" || !token.access_token) {
      return redirectTo("/account?google=failed");
    }
    const profile = await fetch(googleProfile, {
      headers: { Authorization: `Bearer ${token.access_token}` },
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    if (!profile.ok) return redirectTo("/account?google=failed");
    const user = await profile.json() as { sub?: unknown; name?: unknown; email?: unknown; email_verified?: unknown };
    if (typeof user.sub !== "string" || !user.sub || typeof user.email !== "string" ||
        !user.email || user.email_verified !== true) {
      return redirectTo("/account?google=failed");
    }
    const name = typeof user.name === "string" ? user.name.slice(0, 160) : user.email;
    await clearSession(config.login);
    await updateSession(config.login, { user: { id: user.sub, name, email: user.email } satisfies GoogleProfile });
    return redirectTo("/studio");
  } catch {
    return redirectTo("/account?google=failed");
  }
}

export async function getSignedInGoogleUser(request: Request) {
  const config = googleConfig(request);
  return config && getCookie(config.login.name)
    ? (await getSession<{ user: GoogleProfile }>(config.login)).data.user ?? null
    : null;
}

export async function getGoogleSignIn(request: Request) {
  const config = googleConfig(request);
  const user = config ? await getSignedInGoogleUser(request) : null;
  return Response.json({ enabled: Boolean(config), user }, { headers: privateHeaders });
}

export async function endGoogleSignIn(request: Request) {
  const config = googleConfig(request);
  if (!config || request.headers.get("Origin") !== config.origin) {
    return new Response(null, { status: 403, headers: privateHeaders });
  }
  await clearSession(config.login);
  return new Response(null, { status: 204, headers: privateHeaders });
}
