import hashlib
import hmac
import os
import re
import secrets
import time
from urllib.parse import urlsplit

from fastapi import Request
from fastapi.responses import JSONResponse, RedirectResponse

COOKIE = "__Host-viralclip-workbench"
TICKET_TTL = 90
SESSION_TTL = 3600
used_tickets: dict[str, int] = {}


def _https_origin(value: str) -> str:
    url = urlsplit(value)
    if (url.scheme != "https" or not url.hostname or url.username or url.password
            or url.path not in ("", "/") or url.query or url.fragment):
        raise RuntimeError("Hosted Studio origins must be HTTPS origins.")
    return f"{url.scheme}://{url.netloc}"


def hosted_settings() -> tuple[str, str, bytes | None]:
    website = _https_origin(os.getenv("VIRALCLIP_WEB_ORIGIN", ""))
    render = _https_origin(os.getenv("VIRALCLIP_RENDER_ORIGIN") or os.getenv("RENDER_EXTERNAL_URL", ""))
    secret = os.getenv("VIRALCLIP_HANDOFF_SECRET", "").encode()
    return website, render, secret if len(secret) >= 32 else None


def sign_token(secret: bytes, purpose: str, expires: int, nonce: str) -> str:
    payload = f"{purpose}.{expires}.{nonce}"
    return f"{payload}.{hmac.new(secret, payload.encode(), hashlib.sha256).hexdigest()}"


def read_token(token: str, secret: bytes, purpose: str, ttl: int, now: int) -> tuple[str, int] | None:
    match = re.fullmatch(r"(handoff-v1|session-v1)\.(\d{10})\.([a-f0-9]{32})\.([a-f0-9]{64})", token)
    if match is None or match[1] != purpose:
        return None
    expires = int(match[2])
    if not now < expires <= now + ttl:
        return None
    expected = sign_token(secret, purpose, expires, match[3])
    return (match[3], expires) if hmac.compare_digest(token, expected) else None


async def accept_handoff(request: Request, website: str, secret: bytes):
    if request.headers.get("origin") != website:
        return JSONResponse({"detail": "Open the workbench from your ViralClip dashboard."}, status_code=403)
    length = request.headers.get("content-length", "")
    if not length.isdecimal() or not 1 <= int(length) <= 1024:
        return JSONResponse({"detail": "Invalid workbench ticket."}, status_code=400)
    form = await request.form(max_files=0, max_fields=1)
    raw = form.get("ticket")
    now = int(time.time())
    ticket = read_token(raw, secret, "handoff-v1", TICKET_TTL, now) if isinstance(raw, str) else None
    if ticket is None:
        return RedirectResponse(f"{website}/studio", status_code=303)
    nonce, expires = ticket
    for used, deadline in list(used_tickets.items()):
        if deadline <= now:
            used_tickets.pop(used)
    if nonce in used_tickets:
        return RedirectResponse(f"{website}/studio", status_code=303)
    used_tickets[nonce] = expires

    response = RedirectResponse("/workbench/", status_code=303)
    response.set_cookie(
        COOKIE, sign_token(secret, "session-v1", now + SESSION_TTL, secrets.token_hex(16)),
        max_age=SESSION_TTL, secure=True, httponly=True, samesite="lax", path="/",
    )
    return response


async def protect_hosted(request: Request, call_next):
    website, render, secret = hosted_settings()
    path, method = request.url.path, request.method
    if path == "/api/health" and method == "GET":
        response = await call_next(request)
        response.headers["Cache-Control"] = "no-store"
        return response
    if request.headers.get("host", "").lower() != urlsplit(render).netloc.lower():
        return JSONResponse({"detail": "Use the hosted Studio URL."}, status_code=400)
    if path == "/studio" and method == "GET":
        return RedirectResponse(f"{website}/studio")
    if secret is None:
        response = JSONResponse({"detail": "The hosted workbench access setup is incomplete."}, status_code=503)
    elif path == "/auth/enter" and method == "POST":
        response = await accept_handoff(request, website, secret)
    elif not read_token(request.cookies.get(COOKIE, ""), secret, "session-v1", SESSION_TTL, int(time.time())):
        if method == "GET" and path in {"/", "/workbench", "/workbench/"}:
            response = RedirectResponse(f"{website}/studio")
        else:
            response = JSONResponse({"detail": "Open the workbench again from your dashboard to sign in."}, status_code=401)
    elif method not in {"GET", "HEAD", "OPTIONS"} and request.headers.get("origin") != render:
        response = JSONResponse({"detail": "This request must come from the workbench."}, status_code=403)
    else:
        response = await call_next(request)
    response.headers["Cache-Control"] = "private, no-store"
    response.headers["X-Robots-Tag"] = "noindex"
    return response
