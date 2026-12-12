import asyncio
import os
import shutil
import json
import logging
import re
import signal
import subprocess
import sys
import time
import uuid
from pathlib import Path
from tempfile import TemporaryDirectory
from typing import Annotated, List, Literal, Optional
from urllib.parse import parse_qs, urlsplit
from fastapi import APIRouter, UploadFile, File, Form, Depends, HTTPException, BackgroundTasks
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc, update
from starlette.concurrency import run_in_threadpool
from backend.database import async_session, get_db
from backend.models import Clip, Job, Video
from backend.services.clip_cleanup import delete_clip_records, remove_media_files
from backend.schemas import ClipGenerateRequest, ClipLayout, VideoResponse
from backend.config import UPLOAD_DIR, FFMPEG_PATH
from backend.services.video_engine import video_engine
from backend.services.transcription import transcription_service

router = APIRouter(prefix="/api/videos", tags=["Videos"])
VIDEO_SUFFIXES = {".mp4", ".mov", ".mkv", ".webm"}
AUDIO_SUFFIXES = {".mp3", ".wav", ".m4a", ".aac", ".flac", ".ogg"}
STUDIO_HELP = "Download your upload from YouTube Studio under Content → menu → Download, then choose the MP4 here."
LOGGER = logging.getLogger(__name__)
BATCH_KIND = "youtube_to_shorts"
BATCH_ACTIVE = ("queued", "downloading", "transcribing", "selecting", "rendering")


class YouTubeBatchRequest(BaseModel):
    url: str = Field(max_length=2048)
    authorized: bool = False
    duration: Literal[15, 30, 45, 60] = 30
    count: int = Field(default=3, ge=1, le=12)
    captions: Literal["studio", "hormozi", "clean", "neon", "ember", "telugu_village", "telugu_lyric"] = "studio"
    song_mode: bool = False
    gaming_mode: bool = False
    language: Literal["te"] | None = None
    crop_mode: Literal["smart_crop", "center_fill", "tall", "square", "wide", "fit_center", "blur_background", "gameplay_fit"] = "smart_crop"
    start_seconds: int = Field(default=0, ge=0, le=86400)
    window_seconds: Literal[180, 300, 600] | None = None
    layout: ClipLayout | None = None


def youtube_video_url(value: str) -> str:
    try:
        address = urlsplit(value.strip())
        host = address.hostname
        if address.scheme not in {"http", "https"} or address.username or address.password or address.port not in (None, 80, 443):
            raise ValueError
        if host == "youtu.be":
            video_id = address.path.removeprefix("/")
        elif host in {"youtube.com", "www.youtube.com", "m.youtube.com"} and address.path == "/watch":
            video_id = parse_qs(address.query).get("v", [""])[0]
        elif host in {"youtube.com", "www.youtube.com", "m.youtube.com"} and address.path.startswith(("/shorts/", "/live/")):
            video_id = address.path.split("/")[-1]
        else:
            raise ValueError
        if not re.fullmatch(r"[A-Za-z0-9_-]{11}", video_id):
            raise ValueError
    except ValueError:
        raise HTTPException(422, "Enter a link to a single YouTube video.") from None
    return f"https://www.youtube.com/watch?v={video_id}"


def transfer_files(directory):
    files = {}
    for entry in directory.rglob("*"):
        try:
            if entry.is_file() and entry.suffix not in {".log", ".ytdl"}:
                files[entry] = entry.stat().st_size
        except OSError:
            continue
    return files


def run_youtube_transfer(command, directory, *, idle_seconds=90, limit_seconds=2700):
    started = last_progress = time.monotonic()
    previous = {}
    stdout = directory / "stdout.log"
    stderr = directory / "stderr.log"
    launch_options = {"creationflags": subprocess.CREATE_NO_WINDOW} if os.name == "nt" else {"start_new_session": True}
    with stdout.open("wb") as output, stderr.open("wb") as errors:
        with subprocess.Popen(command, stdin=subprocess.DEVNULL, stdout=output, stderr=errors,
                              env={**os.environ, "PYTHONUTF8": "1"}, **launch_options) as process:
            while True:
                try:
                    process.wait(timeout=min(2, idle_seconds, limit_seconds))
                    break
                except subprocess.TimeoutExpired:
                    now = time.monotonic()
                    current = transfer_files(directory)
                    if any(size > previous.get(path, 0) for path, size in current.items()):
                        last_progress = now
                    previous = current
                    if now - last_progress < idle_seconds and now - started < limit_seconds:
                        continue
                    if process.poll() is None:
                        if os.name == "nt":
                            try:
                                subprocess.run(["taskkill", "/PID", str(process.pid), "/T", "/F"], timeout=8,
                                               capture_output=True, creationflags=subprocess.CREATE_NO_WINDOW)
                            except (OSError, subprocess.TimeoutExpired):
                                pass
                            if process.poll() is None:
                                process.kill()
                        else:
                            try:
                                os.killpg(process.pid, signal.SIGKILL)
                            except ProcessLookupError:
                                pass
                    raise subprocess.TimeoutExpired(command[0], limit_seconds if now - started >= limit_seconds else idle_seconds)
    return subprocess.CompletedProcess(command, process.returncode, stdout.read_text(encoding="utf-8", errors="replace"),
                                       stderr.read_text(encoding="utf-8", errors="replace"))


def fetch_youtube(url, video_id, start_seconds=0, window_seconds=None):
    with TemporaryDirectory(prefix=f"youtube-{video_id}-", dir=UPLOAD_DIR) as folder:
        directory = Path(folder)
        ffmpeg = shutil.which(FFMPEG_PATH)
        height = 720
        formats = f"best[height<={height}][ext=mp4]/best[height<={height}][ext=webm]/best"
        if window_seconds and not ffmpeg:
            raise HTTPException(503, "FFmpeg is required to import part of a YouTube video.")
        if ffmpeg:
            # YouTube commonly serves video and audio as separate streams.
            # Prefer H.264 with AAC for a source that browser previews can play.
            avc = f"bestvideo[height<={height}][ext=mp4][vcodec^=avc1][protocol^=http]+bestaudio[ext=m4a][protocol^=http]"
            mp4 = f"bestvideo[height<={height}][ext=mp4][protocol^=http]+bestaudio[ext=m4a][protocol^=http]"
            formats = f"{avc}/{mp4}/bestvideo[height<={height}]+bestaudio/{formats}"
        command = [sys.executable, "-m", "yt_dlp", "--ignore-config", "--no-plugin-dirs",
                   "--no-playlist", "--match-filter", "!is_live", "--no-cache-dir", "--no-progress",
                   "--socket-timeout", "18", "--retries", "2", "--fragment-retries", "2",
                   "--no-simulate", "--print", "after_move:%(filepath)j", "--print", "after_move:%(title)j"]
        if node := shutil.which("node"):
            command += ["--js-runtimes", f"node:{node}"]
        if ffmpeg:
            command += ["--ffmpeg-location", ffmpeg, "--merge-output-format", "mp4/mkv"]
        if window_seconds:
            command += ["--download-sections", f"*{start_seconds}-{start_seconds + window_seconds}",
                        "--downloader-args", "ffmpeg_i:-rw_timeout 25000000"]
        choices = [formats]
        if window_seconds:
            choices.append("best[height<=480][ext=mp4][protocol^=http]/best[height<=480][protocol^=http]")
        for attempt, selected in enumerate(choices):
            target = directory / f"attempt-{attempt + 1}"
            target.mkdir()
            try:
                result = run_youtube_transfer(command + ["-f", selected, "-o", str(target / "video.%(ext)s"), "--", url],
                                              target, limit_seconds=900 if window_seconds else 2700)
            except subprocess.TimeoutExpired:
                if attempt + 1 < len(choices):
                    continue
                raise HTTPException(504, "The YouTube transfer stopped making progress or reached its time limit. "
                                         "Try a 3-minute section, or choose Upload file with a local copy.") from None
            error = result.stderr.lower()
            if result.returncode and attempt + 1 < len(choices) and any(
                clue in error for clue in ("timed out", "ffmpeg exited", "requested format", "i/o error")
            ) and not any(clue in error for clue in ("sign in", "private video", "restricted")):
                continue
            break
        if result.returncode:
            error = result.stderr.lower()
            if "sign in" in error or "private video" in error or "403" in error or "restricted" in error:
                reason = "YouTube requires sign-in or has blocked direct access to this video."
            elif "requested format" in error:
                reason = "YouTube did not offer this video in a format the studio could import."
            elif "unavailable" in error or "not available" in error:
                reason = "YouTube did not make this video available for direct import."
            elif "timed out" in error or "i/o timeout" in error:
                raise HTTPException(504, "The YouTube stream stalled. Try a shorter section, or choose Upload file with a local copy.")
            else:
                reason = "A downloadable video file could not be retrieved from YouTube."
            raise HTTPException(502, f"{reason} {STUDIO_HELP}")
        try:
            path_line, title_line = result.stdout.splitlines()[-2:]
            path = Path(json.loads(path_line)).resolve()
            title = str(json.loads(title_line))[:255]
            if path.parent != target.resolve() or path.suffix.lower() not in VIDEO_SUFFIXES or not path.is_file():
                raise ValueError
            info = video_engine.probe_media(str(path))
        except (ValueError, RuntimeError):
            raise HTTPException(502, f"YouTube returned no usable video file. {STUDIO_HELP}") from None
        destination = UPLOAD_DIR / f"{video_id}{path.suffix.lower()}"
        path.replace(destination)
        if window_seconds:
            minutes, seconds = divmod(start_seconds, 60)
            title = f"{title[:219]} [{minutes}:{seconds:02d} · {round(info['duration'])}s excerpt]"
        return title, destination, info

def background_transcribe_video(video_id: str, file_path: str, language=None, song_mode=False):
    import asyncio
    from backend.database import async_session
    from backend.models import Video, Job
    
    async def _run():
        async with async_session() as session:
            # Update job and video status
            res = await session.execute(select(Video).where(Video.id == video_id))
            video = res.scalars().first()
            if not video:
                return
            video.status = "transcribing"
            await session.commit()
            
            try:
                transcript_data = transcription_service.transcribe(file_path, language=language, song_mode=song_mode)
                video.transcript_json = json.dumps(transcript_data)
                video.status = "ready"
                await session.commit()
            except Exception as e:
                video.status = "error"
                video.error_message = str(e)
                await session.commit()
    asyncio.run(_run())


def imported_video(video_id, title, file, info):
    return Video(id=video_id, title=title, original_filename=file.name, file_path=str(file),
                 file_size=file.stat().st_size, duration=info["duration"], width=info["width"],
                 height=info["height"], fps=info["fps"], status="transcribing")


async def update_batch(job_id, status, message):
    async with async_session() as session:
        item = await session.get(Job, job_id)
        if item:
            item.status = status
            item.message = message[:255]
            await session.commit()


async def run_youtube_batch(job_id, video_id, url, options):
    from backend.routers.clips import generate_clips

    try:
        selection = f"{options.window_seconds // 60}-minute section" if options.window_seconds else "full video"
        await update_batch(job_id, "downloading", f"Downloading the {selection} from YouTube.")
        if options.window_seconds:
            transfer = asyncio.create_task(run_in_threadpool(fetch_youtube, url, video_id,
                                        options.start_seconds, options.window_seconds))
        else:
            transfer = asyncio.create_task(run_in_threadpool(fetch_youtube, url, video_id))
        received = 0
        last_message = ""
        while not (await asyncio.wait([transfer], timeout=5))[0]:
            for folder in UPLOAD_DIR.glob(f"youtube-{video_id}-*"):
                received = max(received, sum(transfer_files(folder).values()))
            if received >= 1024 * 1024:
                message = f"Downloading the {selection} · at least {received // (1024 * 1024)} MB received."
            else:
                message = f"Opening the YouTube stream for the {selection}."
            if message != last_message:
                await update_batch(job_id, "downloading", message)
                last_message = message
        title, filepath, info = transfer.result()
        async with async_session() as session:
            session.add(imported_video(video_id, title, filepath, info))
            await session.commit()

        await update_batch(job_id, "transcribing", "Analyzing the song and listening for lyrics." if options.song_mode
                           else "Analyzing the video and transcribing speech.")
        await run_in_threadpool(background_transcribe_video, video_id, str(filepath), options.language, options.song_mode)
        await update_batch(job_id, "selecting", "Selecting moments for your Shorts.")
        render_tasks = BackgroundTasks()
        async with async_session() as session:
            video = await session.get(Video, video_id)
            if not video or video.status != "ready":
                raise RuntimeError(video.error_message if video and video.error_message else "Source analysis failed.")
            await generate_clips(ClipGenerateRequest(video_id=video_id, preset_durations=[options.duration],
                                target_count=options.count, virality_threshold=0, subtitle_style=options.captions,
                                background_music=None, layout=options.layout, crop_mode=options.crop_mode,
                                song_mode=options.song_mode, gaming_mode=options.gaming_mode,
                                telugu_mode=options.language == "te"), render_tasks, session)

        await update_batch(job_id, "rendering", "Rendering your Shorts.")
        await render_tasks()
        async with async_session() as session:
            clips = (await session.scalars(select(Clip).where(Clip.video_id == video_id))).all()
            rendered = sum(clip.status == "ready" for clip in clips)
        if not rendered:
            detail = next((clip.error_message for clip in clips if clip.error_message), "No Shorts could be rendered.")
            await update_batch(job_id, "failed", detail)
            return
        message = f"{rendered} Short{'s are' if rendered != 1 else ' is'} ready."
        if rendered != len(clips):
            message += " Open the clip library to retry failed clips."
        await update_batch(job_id, "completed", message)
    except HTTPException as exc:
        await update_batch(job_id, "failed", str(exc.detail))
    except Exception:
        LOGGER.exception("YouTube clip batch %s failed", job_id)
        await update_batch(job_id, "failed", "The studio could not finish this batch. Open My sources to retry an imported video.")


async def mark_interrupted_batches():
    from backend.routers.clips import CLIP_RENDER_JOB

    async with async_session() as session:
        active = (await session.scalars(select(Job).where(Job.job_type == BATCH_KIND,
                                                          Job.status.in_(BATCH_ACTIVE)))).all()
        for job in active:
            job.status = "failed"
            job.message = "The studio restarted during this batch. Start a new batch or use the saved source if it is ready."
            await session.execute(update(Video).where(Video.id == job.target_id, Video.status == "transcribing")
                                  .values(status="error", error_message="The studio restarted during transcription."))
            await session.execute(update(Clip).where(Clip.video_id == job.target_id, Clip.status == "rendering")
                                  .values(status="error", error_message="The studio restarted during rendering."))
        await session.execute(update(Job).where(Job.job_type == CLIP_RENDER_JOB, Job.status == "running")
                              .values(status="failed", message="The studio restarted during rendering."))
        await session.execute(update(Clip).where(Clip.status == "rendering")
                              .values(status="error", error_message="The studio restarted during rendering."))
        await session.commit()


@router.post("/youtube-batches", status_code=202)
async def start_youtube_batch(request: YouTubeBatchRequest, background_tasks: BackgroundTasks,
                              db: AsyncSession = Depends(get_db)):
    if not request.authorized:
        raise HTTPException(422, "Confirm that you own this video or have permission to download and edit it.")
    if request.start_seconds and request.window_seconds is None:
        raise HTTPException(422, "Choose a source window when starting after the beginning of the video.")
    from backend.routers.clips import validate_layout
    validate_layout(request.layout)
    url = youtube_video_url(request.url)
    job = Job(id=str(uuid.uuid4()), target_id=str(uuid.uuid4()), job_type=BATCH_KIND, status="queued",
              message="Your YouTube batch is queued.")
    db.add(job)
    await db.commit()
    background_tasks.add_task(run_youtube_batch, job.id, job.target_id, url, request)
    return {"id": job.id, "status": job.status, "message": job.message}


async def batch_response(job: Job, db: AsyncSession):
    video = await db.get(Video, job.target_id)
    clips = (await db.scalars(select(Clip.id).where(Clip.video_id == job.target_id)
                              .order_by(desc(Clip.virality_score)))).all() if video else []
    return {"id": job.id, "status": job.status, "message": job.message, "clip_ids": clips,
            "source": {"id": video.id, "title": video.title} if video else None}


@router.get("/youtube-batches/latest")
async def latest_youtube_batch(db: AsyncSession = Depends(get_db)):
    job = await db.scalar(select(Job).where(
        Job.job_type == BATCH_KIND, Job.status == "completed",
    ).order_by(desc(Job.created_at)).limit(1))
    if not job:
        raise HTTPException(404, "No completed YouTube batch yet.")
    return await batch_response(job, db)


@router.get("/youtube-batches/{job_id}")
async def youtube_batch_status(job_id: str, db: AsyncSession = Depends(get_db)):
    job = await db.get(Job, job_id)
    if not job or job.job_type != BATCH_KIND:
        raise HTTPException(404, "This YouTube batch is no longer available.")
    return await batch_response(job, db)

@router.post("/upload", response_model=VideoResponse)
async def upload_video(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    title: Optional[str] = Form(None),
    language: Literal["te"] | None = Form(None),
    song_mode: bool = Form(False),
    start_seconds: Annotated[int, Form(ge=0, le=86400)] = 0,
    window_seconds: Annotated[Literal["180", "300", "600"] | None, Form()] = None,
    db: AsyncSession = Depends(get_db)
):
    video_id = str(uuid.uuid4())
    ext = Path(file.filename or "").suffix.lower()
    audio_source = ext in AUDIO_SUFFIXES
    if ext not in VIDEO_SUFFIXES and not audio_source:
        raise HTTPException(415, "Choose a video or an MP3, WAV, M4A, AAC, FLAC, or OGG track.")
    if start_seconds and not window_seconds:
        raise HTTPException(422, "Choose a section length when starting after the beginning.")
    if window_seconds and audio_source:
        raise HTTPException(422, "Choose Full source for an audio-only file.")
    saved_filename = f"{video_id}{ext}"
    dest_path = UPLOAD_DIR / saved_filename

    def store_source():
        with dest_path.open("wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        if window_seconds:
            excerpt = UPLOAD_DIR / f"{video_id}-section.mp4"
            try:
                info = video_engine.probe_media(str(dest_path))
                if start_seconds >= info["duration"]:
                    raise RuntimeError("Start time must be before the end of the uploaded video.")
                subprocess.run(
                    [FFMPEG_PATH, "-v", "error", "-nostdin", "-ss", str(start_seconds),
                     "-i", str(dest_path), "-t", window_seconds, "-map", "0:V:0", "-map", "0:a:0?",
                     "-vf", "scale=w='min(iw,1920)':h='min(ih,1920)':force_original_aspect_ratio=decrease:force_divisible_by=2",
                     "-c:v", "libx264", "-threads", "3", "-preset", "ultrafast", "-pix_fmt", "yuv420p",
                     "-c:a", "aac", "-movflags", "+faststart", str(excerpt)],
                    check=True, capture_output=True, timeout=900,
                )
                return excerpt
            except (OSError, subprocess.SubprocessError):
                excerpt.unlink(missing_ok=True)
                raise RuntimeError("Could not create this section. Check the source video or choose a shorter section.") from None
            finally:
                dest_path.unlink(missing_ok=True)
        if not audio_source:
            return dest_path
        visual = dest_path.with_suffix(".mp4")
        try:
            subprocess.run(
                [FFMPEG_PATH, "-v", "error", "-nostdin", "-y", "-protocol_whitelist", "file",
                 "-format_whitelist", "mp3,wav,mov,mp4,m4a,aac,flac,ogg", "-i", str(dest_path),
                 "-filter_complex_threads", "2", "-filter_complex",
                 "[0:a:0]volume=2.8,showwaves=s=608x218:mode=cline:rate=24:colors=0xc8f97b|0x5de9bc,"
                 "format=rgb24,pad=720:1280:56:510:color=0x101f1a,"
                 "drawbox=x=48:y=490:w=624:h=258:color=0x355e4e:t=2,format=yuv420p[v]",
                 "-map", "[v]", "-map", "0:a:0", "-map_metadata", "-1", "-c:v", "libx264",
                 "-pix_fmt", "yuv420p", "-preset", "ultrafast", "-threads", "3", "-c:a", "aac",
                 "-b:a", "192k", "-movflags", "+faststart", str(visual)],
                check=True, capture_output=True, timeout=360,
            )
        except (OSError, subprocess.SubprocessError):
            visual.unlink(missing_ok=True)
            raise RuntimeError("Could not open this audio track. Try a readable MP3, WAV, or M4A.") from None
        finally:
            dest_path.unlink(missing_ok=True)
        return visual

    try:
        dest_path = await run_in_threadpool(store_source)
        info = await run_in_threadpool(video_engine.probe_media, str(dest_path))
    except RuntimeError as error:
        dest_path.unlink(missing_ok=True)
        raise HTTPException(422, str(error)) from error
    video_title = title or Path(file.filename).stem
    if window_seconds:
        minutes, seconds = divmod(start_seconds, 60)
        video_title = f"{video_title[:219]} [{minutes}:{seconds:02d} · {round(info['duration'])}s excerpt]"

    new_video = Video(
        id=video_id,
        title=video_title,
        original_filename=file.filename,
        file_path=str(dest_path),
        file_size=os.path.getsize(dest_path),
        duration=info.get("duration", 0.0),
        width=info.get("width", 1920),
        height=info.get("height", 1080),
        fps=info.get("fps", 30.0),
        status="transcribing"
    )
    db.add(new_video)
    await db.commit()
    await db.refresh(new_video)

    # Spawn background transcription
    background_tasks.add_task(background_transcribe_video, video_id, str(dest_path), language, song_mode or audio_source)

    return VideoResponse(
        id=new_video.id,
        title=new_video.title,
        original_filename=new_video.original_filename,
        file_path=new_video.file_path,
        file_size=new_video.file_size,
        duration=new_video.duration,
        width=new_video.width,
        height=new_video.height,
        fps=new_video.fps,
        status=new_video.status,
        created_at=new_video.created_at
    )

@router.post("/download-youtube", response_model=VideoResponse)
async def download_youtube(
    background_tasks: BackgroundTasks,
    url: str = Form(...),
    authorized: bool = Form(False),
    db: AsyncSession = Depends(get_db)
):
    from starlette.concurrency import run_in_threadpool

    if not authorized:
        raise HTTPException(422, "Confirm that you own this video or have permission to download and edit it.")
    url = youtube_video_url(url)
    video_id = str(uuid.uuid4())
    video_title, downloaded_file, info = await run_in_threadpool(fetch_youtube, url, video_id)
    new_video = imported_video(video_id, video_title, Path(downloaded_file), info)
    db.add(new_video)
    await db.commit()
    await db.refresh(new_video)

    background_tasks.add_task(background_transcribe_video, video_id, str(downloaded_file))

    return VideoResponse(
        id=new_video.id,
        title=new_video.title,
        original_filename=new_video.original_filename,
        file_path=new_video.file_path,
        file_size=new_video.file_size,
        duration=new_video.duration,
        width=new_video.width,
        height=new_video.height,
        fps=new_video.fps,
        status=new_video.status,
        created_at=new_video.created_at
    )

@router.get("", response_model=List[VideoResponse])
async def list_videos(db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(Video).order_by(desc(Video.created_at)))
    videos = res.scalars().all()
    return [
        VideoResponse(
            id=v.id,
            title=v.title,
            original_filename=v.original_filename,
            file_path=v.file_path,
            file_size=v.file_size,
            duration=v.duration,
            width=v.width,
            height=v.height,
            fps=v.fps,
            status=v.status,
            created_at=v.created_at,
            error_message=v.error_message
        )
        for v in videos
    ]

@router.get("/{video_id}")
async def get_video(video_id: str, db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(Video).where(Video.id == video_id))
    video = res.scalars().first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    transcript = json.loads(video.transcript_json) if video.transcript_json else None
    return {
        "id": video.id,
        "title": video.title,
        "duration": video.duration,
        "width": video.width,
        "height": video.height,
        "fps": video.fps,
        "status": video.status,
        "transcript": transcript,
        "created_at": video.created_at
    }

@router.get("/{video_id}/stream")
async def stream_video(video_id: str, db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(Video).where(Video.id == video_id))
    video = res.scalars().first()
    if not video or not os.path.exists(video.file_path):
        raise HTTPException(status_code=404, detail="Video file not found")
    return FileResponse(video.file_path, media_type="video/mp4")

@router.delete("/{video_id}")
async def delete_video(video_id: str, db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(Video).where(Video.id == video_id))
    video = res.scalars().first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    clips = (await db.scalars(select(Clip).where(Clip.video_id == video_id))).all()
    paths = await delete_clip_records(db, list(clips))
    paths.append(video.file_path)
    await db.delete(video)
    await db.commit()
    remove_media_files(paths)
    return {"status": "deleted", "id": video_id}
