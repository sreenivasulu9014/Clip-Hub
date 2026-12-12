from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse, RedirectResponse

from backend.database import init_db
from backend.config import MUSIC_DIR, BASE_DIR, HOSTED_STUDIO
from backend.hosted_access import hosted_settings, protect_hosted
from backend.services.audio_engine import audio_engine

from backend.routers import (
    videos,
    clips,
    editor,
    subtitles,
    music,
    youtube,
    calendar,
    analytics,
    telugu,
    settings
)

@asynccontextmanager
async def lifespan(app: FastAPI):
    if HOSTED_STUDIO:
        hosted_settings()
    # Initialize DB tables & seed music
    await init_db()
    await videos.mark_interrupted_batches()
    audio_engine.ensure_default_music()
    yield

app = FastAPI(
    title="ViralClip AI Studio API",
    description="Free, Self-Hosted AI Video Clipping & YouTube Shorts Automation Platform",
    version="1.0.0",
    lifespan=lifespan,
    docs_url=None if HOSTED_STUDIO else "/docs",
    redoc_url=None if HOSTED_STUDIO else "/redoc",
    openapi_url=None if HOSTED_STUDIO else "/openapi.json",
)

LOCAL_WEB_ORIGINS = {
    "http://127.0.0.1:5173", "http://127.0.0.1:8010",
    "http://localhost:5173", "http://localhost:8010",
}


@app.middleware("http")
async def require_local_request(request: Request, call_next):
    if HOSTED_STUDIO:
        return await protect_hosted(request, call_next)
    host = request.headers.get("host", "").partition(":")[0].lower()
    if host not in {"127.0.0.1", "localhost"}:
        return JSONResponse({"detail": "Use the local Studio URL."}, status_code=400)
    origin = request.headers.get("origin")
    if request.headers.get("sec-fetch-site") == "cross-site" or (
        origin is not None and origin not in LOCAL_WEB_ORIGINS
    ):
        return JSONResponse({"detail": "Cross-site access to the local Studio is disabled."}, status_code=403)
    return await call_next(request)

# Mount static asset routes
app.mount("/static/music", StaticFiles(directory=str(MUSIC_DIR)), name="music")

# Include Routers
app.include_router(videos.router)
app.include_router(clips.router)
app.include_router(editor.router)
app.include_router(subtitles.router)
app.include_router(music.router)
app.include_router(youtube.router)
app.include_router(calendar.router)
app.include_router(analytics.router)
app.include_router(telugu.router)
app.include_router(settings.router)

# The GitHub site's local proxy exposes this workbench at the same origin.
dist_dir = BASE_DIR / "frontend" / "dist"
if (dist_dir / "assets").is_dir():
    app.mount("/workbench/assets", StaticFiles(directory=str(dist_dir / "assets")), name="workbench-assets")


@app.get("/")
async def studio_index():
    return RedirectResponse("/workbench/")


@app.get("/workbench")
async def workbench_redirect():
    return RedirectResponse("/workbench/")


@app.get("/workbench/")
async def serve_workbench():
    index = dist_dir / "index.html"
    if not index.is_file():
        return JSONResponse({"detail": "Build the workbench with npm --prefix frontend run build."}, status_code=503)
    return FileResponse(index, headers={"Cache-Control": "no-cache"})

@app.get("/api/health")
async def health_check():
    status = {
        "status": "healthy",
        "app": "ViralClip AI Studio",
        "version": "1.0.0"
    }
    if HOSTED_STUDIO:
        _, _, secret = hosted_settings()
        status["workbench_auth"] = "configured" if secret else "setup_required"
    return status

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.app:app", host="127.0.0.1", port=8010)
