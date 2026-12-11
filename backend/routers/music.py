import re
import shutil
import subprocess
import uuid
from pathlib import Path
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from fastapi.responses import FileResponse
from starlette.concurrency import run_in_threadpool
from backend.services.audio_engine import audio_engine, track_info, track_path
from backend.config import MUSIC_DIR

router = APIRouter(prefix="/api/music", tags=["Music"])

@router.get("/tracks")
async def list_tracks():
    return await run_in_threadpool(audio_engine.list_tracks)

@router.get("/{track_id}/stream")
async def stream_track(track_id: str):
    target = track_path(track_id)
    if not target:
        raise HTTPException(status_code=404, detail="Music track not found")
    media_type = "audio/wav" if target.suffix == ".wav" else "audio/mpeg"
    return FileResponse(str(target), media_type=media_type)

@router.post("/upload")
async def upload_music(file: UploadFile = File(...), name: str = Form(None)):
    original = Path(file.filename or "")
    ext = original.suffix.lower()
    if ext not in {".mp3", ".wav"}:
        raise HTTPException(415, "Choose an MP3 or WAV background track.")
    slug = re.sub(r"[^\w\u0c00-\u0c7f]+", "_", name or original.stem).strip("_")[:72] or "Track"
    dest = MUSIC_DIR / f"{slug}-{uuid.uuid4().hex[:12]}{ext}"
    pending = dest.with_suffix(".upload")

    def save():
        try:
            with pending.open("xb") as buffer:
                shutil.copyfileobj(file.file, buffer)
            track_info(pending)
            pending.replace(dest)
            return track_info(dest)
        except (OSError, ValueError, subprocess.SubprocessError):
            raise HTTPException(422, "Choose a readable MP3 or WAV track.") from None
        finally:
            pending.unlink(missing_ok=True)

    return await run_in_threadpool(save)
