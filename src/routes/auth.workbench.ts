import { createFileRoute } from "@tanstack/react-router";
import { getSignedInGoogleUser } from "@/lib/google-auth.server";

const privateHeaders = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "strict-origin-when-cross-origin",
};

async function handoffToWorkbench(request: Request) {
  const user = await getSignedInGoogleUser(request);
  if (!user) return new Response(null, { status: 303, headers: { ...privateHeaders, Location: "/account" } });
  const owner = process.env["VIRALCLIP_OWNER_EMAIL"]?.trim().toLowerCase();
  if (!owner || user.email.toLowerCase() !== owner) {
    return new Response("This workbench is available to its owner. Use the owner's Google account.", { status: 403, headers: privateHeaders });
  }
  const secret = process.env["VIRALCLIP_HANDOFF_SECRET"];
  const render = process.env["VIRALCLIP_RENDER_ORIGIN"];
  if (!secret || new TextEncoder().encode(secret).length < 32 || !render) {
    return new Response("The hosted workbench connection needs to be configured.", { status: 503, headers: privateHeaders });
  }
  let destination: URL;
  try {
    const url = new URL(render);
    if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" || url.search || url.hash) throw new Error();
    destination = new URL("/auth/enter", url.origin);
  } catch {
    return new Response("The hosted workbench URL must be an HTTPS origin.", { status: 503, headers: privateHeaders });
  }
  const nonce = crypto.randomUUID().replaceAll("-", "");
  const payload = `handoff-v1.${Math.floor(Date.now() / 1000) + 90}.${nonce}`;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  const hex = Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("");
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><title>Open ViralClip workbench</title>
    <form id="handoff" method="post" action="${destination.href}">
      <input type="hidden" name="ticket" value="${payload}.${hex}">
      <button type="submit">Continue to the workbench</button>
    </form><script nonce="${nonce}">document.getElementById("handoff").submit()</script></html>`, {
    headers: {
      ...privateHeaders,
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": `default-src 'none'; script-src 'nonce-${nonce}'; form-action ${destination.origin}; frame-ancestors 'none'; base-uri 'none'`,
      "X-Robots-Tag": "noindex",
    },
  });
}

export const Route = createFileRoute("/auth/workbench")({
  server: { handlers: { GET: ({ request }) => handoffToWorkbench(request) } },
});
