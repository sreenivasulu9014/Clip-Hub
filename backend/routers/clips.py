import os
import json
import re
import uuid
from io import BytesIO
from pathlib import Path
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, File, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from starlette.concurrency import run_in_threadpool
from PIL import Image, UnidentifiedImageError
from backend.database import get_db
from backend.models import Video, Clip, Job
from backend.schemas import ClipGenerateRequest, ClipLayout, ClipPostDetails, ClipResponse, ClipUpdateRequest
from backend.config import CLIP_DIR, STORAGE_DIR
from backend.services.audio_engine import track_path
from backend.services.ai_clipper import ai_clipper
from backend.services.video_engine import video_engine
from backend.services.subtitle_engine import subtitle_engine
from backend.services.face_tracker import face_tracker
from backend.services.thumbnail_engine import thumbnail_engine

router = APIRouter(prefix="/api/clips", tags=["Clips"])
LOGO_DIR = STORAGE_DIR / "overlay-logos"
CLIP_RENDER_JOB = "clip_render"


def logo_path(logo_id):
    if logo_id and re.fullmatch(r"[a-f0-9]{32}", logo_id):
        return LOGO_DIR / f"{logo_id}.png"
    return None


def validate_layout(layout):
    if layout is None:
        return
    if layout.logo.enabled:
        file = logo_path(layout.logo.id)
        if not file or not file.is_file():
            raise HTTPException(422, "Upload a logo image or turn off the logo layer.")
    if layout.subtitle.enabled and not layout.subtitle.text.strip():
        raise HTTPException(422, "Enter text for the subtitle or turn off the subtitle layer.")
    if layout.action.enabled and not layout.action.text.strip():
        raise HTTPException(422, "Enter text for the call to action or turn it off.")


@router.post("/overlay-logo", status_code=201)
async def upload_overlay_logo(file: UploadFile = File(...)):
    limit = 4 * 1024 * 1024
    data = await file.read(limit + 1)
    if len(data) > limit:
        raise HTTPException(413, "Choose a logo image under 4 MB.")
    try:
        with Image.open(BytesIO(data)) as img:
            if img.format not in {"PNG", "JPEG", "WEBP"} or img.width * img.height > 16_000_000:
                raise ValueError
            img.thumbnail((384, 384), Image.Resampling.LANCZOS)
            clean = img.convert("RGBA")
    except (Image.DecompressionBombError, UnidentifiedImageError, OSError, ValueError):
        raise HTTPException(422, "Choose a readable PNG, JPEG, or WebP logo.") from None
    LOGO_DIR.mkdir(parents=True, exist_ok=True)
    logo_id = uuid.uuid4().hex
    with logo_path(logo_id).open("xb") as handle:
        clean.save(handle, "PNG")
    return {"id": logo_id}


@router.get("/overlay-logo/{logo_id}")
async def get_overlay_logo(logo_id: str):
    file = logo_path(logo_id)
    if not file or not file.is_file():
        raise HTTPException(404, "Logo image not found.")
    return FileResponse(file, media_type="image/png", headers={"Cache-Control": "private, max-age=31536000, immutable"})

def format_clip_response(c: Clip) -> ClipResponse:
    titles = json.loads(c.title_suggestions_json) if c.title_suggestions_json else [c.title]
    breakdown = json.loads(c.score_breakdown_json) if c.score_breakdown_json else {}
    hashtags = json.loads(c.hashtags_json) if c.hashtags_json else []
    keywords = json.loads(c.keywords_json) if c.keywords_json else []
    return ClipResponse(
        id=c.id,
        video_id=c.video_id,
        title=c.title,
        title_suggestions=titles,
        description=c.description,
        hook=c.hook,
        start_time=c.start_time,
        end_time=c.end_time,
        duration=c.duration,
        virality_score=c.virality_score,
        score_breakdown=breakdown,
        reason=c.reason,
        hashtags=hashtags,
        keywords=keywords,
        cta=c.cta,
        subtitle_style=c.subtitle_style,
        music_track=c.music_track,
        music_volume=c.music_volume,
        crop_mode=c.crop_mode,
        clip_path=c.clip_path,
        thumbnail_path=c.thumbnail_path,
        status=c.status,
        error_message=c.error_message,
        layout=ClipLayout.model_validate_json(c.layout_json) if c.layout_json else None,
        is_approved=c.is_approved,
        is_published=c.is_published,
        created_at=c.created_at
    )

def background_render_clip(clip_id: str):
    import asyncio
    from backend.database import async_session
    
    async def _run():
        async with async_session() as session:
            res = await session.execute(select(Clip).where(Clip.id == clip_id))
            clip = res.scalars().first()
            if not clip:
                return
            
            res_v = await session.execute(select(Video).where(Video.id == clip.video_id))
            video = res_v.scalars().first()
            if not video:
                return
            
            clip.status = "rendering"
            clip.error_message = None
            job = Job(job_type=CLIP_RENDER_JOB, target_id=clip.id, status="running", progress=0,
                      message="Rendering the vertical MP4.")
            session.add(job)
            await session.commit()
            ass_path = None
            try:
                # 1. Analyze face center if smart_crop
                crop_center_x = None
                if clip.crop_mode == "smart_crop":
                    crop_center_x = face_tracker.analyze_crop_center(
                        video.file_path, clip.start_time, clip.end_time, video.width
                    )
                
                # 2. Generate animated ASS subtitles
                layout = ClipLayout.model_validate_json(clip.layout_json) if clip.layout_json else None
                validate_layout(layout)
                transcript_data = json.loads(video.transcript_json) if video.transcript_json else {}
                words_flat = [word for seg in transcript_data.get("segments", []) for word in seg.get("words", [])]
                if words_flat or layout:
                    ass_path = subtitle_engine.generate_ass(
                        words_flat, clip.start_time, clip.end_time, clip.subtitle_style,
                        layout=layout, title=clip.title, hook=clip.hook or "",
                    )
                
                # 3. Check music track
                music = track_path(clip.music_track)
                
                # 4. Render vertical 1080x1920 Short
                output_clip_path = str(CLIP_DIR / f"clip_{clip.id}.mp4")
                rendered_path = video_engine.render_clip(
                    source_path=video.file_path,
                    start_time=clip.start_time,
                    end_time=clip.end_time,
                    crop_mode=clip.crop_mode,
                    crop_center_x=crop_center_x,
                    ass_subtitle_path=ass_path,
                    music_path=str(music) if music else None,
                    music_volume=clip.music_volume,
                    output_path=output_clip_path,
                    logo_path=logo_path(layout.logo.id) if layout and layout.logo.enabled else None,
                    logo_layout=layout.logo if layout and layout.logo.enabled else None,
                )
                
                # 5. Generate high-impact thumbnail
                thumb_path = thumbnail_engine.generate_thumbnail(
                    video_path=rendered_path,
                    timestamp=min(1.0, clip.duration / 2),
                    hook_text=clip.hook or clip.title
                )
                
                clip.clip_path = rendered_path
                clip.thumbnail_path = thumb_path
                clip.status = "ready"
                job.status = "completed"
                job.progress = 100
                job.message = "MP4 and thumbnail ready."
                await session.commit()
            except Exception as e:
                clip.status = "error"
                clip.error_message = str(e)
                job.status = "failed"
                job.message = (str(e) or "Render failed.")[:255]
                await session.commit()
            finally:
                if ass_path:
                    Path(ass_path).unlink(missing_ok=True)
    asyncio.run(_run())

@router.post("/generate", response_model=List[ClipResponse])
async def generate_clips(
    req: ClipGenerateRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    validate_layout(req.layout)
    res = await db.execute(select(Video).where(Video.id == req.video_id))
    video = res.scalars().first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    if video.status in {"transcribing", "analyzing"}:
        raise HTTPException(409, "This source is still being analyzed. Wait for it to show Ready, then generate clips.")
    if not os.path.isfile(video.file_path):
        raise HTTPException(422, "The source file is missing. Import the video again.")
    if not req.preset_durations or any(duration < 1 or duration > 60 for duration in req.preset_durations):
        raise HTTPException(422, "Choose clip lengths between 1 and 60 seconds.")

    transcript_data = json.loads(video.transcript_json) if video.transcript_json else {}
    segments = transcript_data.get("segments", [])
    from backend.routers.videos import AUDIO_SUFFIXES
    audio_source = Path(video.original_filename).suffix.lower() in AUDIO_SUFFIXES
    if audio_source:
        req.crop_mode = "center_fill"
        if not req.layout:
            req.layout = ClipLayout()
        if not req.layout.title.enabled and not (req.layout.hook.enabled and req.layout.hook.text.strip()):
            req.layout.title.enabled = True
            req.layout.title.y = 23
            req.layout.title.seconds = 0
    try:
        media = await run_in_threadpool(video_engine.probe_media, video.file_path)
    except RuntimeError as exc:
        raise HTTPException(422, str(exc)) from exc
    duration = video.duration
    if media["has_audio"] and min(15, duration / 2) <= media["audio_end"] < duration - 2:
        duration = media["audio_end"]

    candidates = await run_in_threadpool(
        ai_clipper.analyze_segments_for_clips,
        segments=segments,
        video_duration=duration,
        preset_durations=req.preset_durations,
        target_count=req.target_count,
        telugu_mode=req.telugu_mode or transcript_data.get("language") == "te",
        song_mode=req.song_mode or audio_source,
        gaming_mode=req.gaming_mode and not audio_source,
        video_path=video.file_path,
        source_title=video.title,
        minimum_score=req.virality_threshold,
    )

    layout_json = req.layout.stored_json() if req.layout else None
    previous = (await db.scalars(select(Clip).where(
        Clip.video_id == video.id, Clip.status == "ready", Clip.crop_mode == req.crop_mode,
        Clip.subtitle_style == req.subtitle_style, Clip.music_track == req.background_music,
        Clip.music_volume == .15,
        Clip.layout_json == layout_json,
    ))).all()
    reusable = {(clip.start_time, clip.end_time): clip for clip in previous
                if clip.clip_path and os.path.isfile(clip.clip_path)}
    created_clips = []
    for cand in candidates:
        existing = reusable.get((cand["start_time"], cand["end_time"]))
        if existing:
            existing.virality_score = cand["virality_score"]
            existing.score_breakdown_json = json.dumps(cand["score_breakdown"])
            existing.reason = cand["reason"]
            created_clips.append(existing)
            continue
        clip_id = str(uuid.uuid4())
        new_clip = Clip(
            id=clip_id,
            video_id=video.id,
            title=cand["title"],
            title_suggestions_json=json.dumps(cand["title_suggestions"]),
            layout_json=layout_json,
            description=cand["description"],
            hook=cand["hook"],
            start_time=cand["start_time"],
            end_time=cand["end_time"],
            duration=cand["duration"],
            virality_score=cand["virality_score"],
            score_breakdown_json=json.dumps(cand["score_breakdown"]),
            reason=cand["reason"],
            hashtags_json=json.dumps(cand["hashtags"]),
            keywords_json=json.dumps(cand["keywords"]),
            cta=cand["cta"],
            subtitle_style=req.subtitle_style,
            music_track=req.background_music,
            music_volume=0.15,
            crop_mode=req.crop_mode,
            status="rendering",
            is_approved=False,
            is_published=False
        )
        db.add(new_clip)
        created_clips.append(new_clip)

    if not created_clips:
        raise HTTPException(422, "No clips met these settings. Try a lower minimum score or a shorter target duration.")
    await db.commit()
    for c in created_clips:
        await db.refresh(c)

    for clip in created_clips:
        if clip.status != "ready":
            background_tasks.add_task(background_render_clip, clip.id)

    return [format_clip_response(c) for c in created_clips]

@router.get("", response_model=List[ClipResponse])
async def list_clips(
    video_id: Optional[str] = None,
    approved_only: bool = False,
    db: AsyncSession = Depends(get_db)
):
    query = select(Clip).order_by(desc(Clip.virality_score))
    if video_id:
        query = query.where(Clip.video_id == video_id)
    if approved_only:
        query = query.where(Clip.is_approved == True)
    res = await db.execute(query)
    clips = res.scalars().all()
    return [format_clip_response(c) for c in clips]

@router.get("/{clip_id}", response_model=ClipResponse)
async def get_clip(clip_id: str, db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(Clip).where(Clip.id == clip_id))
    clip = res.scalars().first()
    if not clip:
        raise HTTPException(status_code=404, detail="Clip not found")
    return format_clip_response(clip)


@router.get("/{clip_id}/post-details", response_model=ClipPostDetails)
async def get_post_details(clip_id: str, db: AsyncSession = Depends(get_db)):
    clip = await db.get(Clip, clip_id)
    if not clip:
        raise HTTPException(404, "Clip not found")
    if clip.post_details_json:
        return ClipPostDetails.model_validate_json(clip.post_details_json)

    hashtags = list(dict.fromkeys(
        "#" + clean for tag in json.loads(clip.hashtags_json or "[]")
        if (clean := re.sub(r"[^\w]", "", tag)[:79])
    ))
    topics = list(dict.fromkeys(
        tag.strip()[:80] for tag in json.loads(clip.keywords_json or "[]") if tag.strip()
    ))
    summary = (clip.description or clip.hook or "").strip()
    return ClipPostDetails.model_validate({
        "youtube": {
            "title": clip.title.strip()[:100] or "Untitled Short",
            "description": summary[:4000],
            "hashtags": list(dict.fromkeys(["#Shorts", *hashtags]))[:12],
            "tags": topics[:20],
        },
        "instagram": {
            "caption": summary.split("\n\n", 1)[0][:1800],
            "hashtags": [tag for tag in hashtags if tag.lower() != "#shorts"][:5],
        },
    })


@router.put("/{clip_id}/post-details", response_model=ClipPostDetails)
async def save_post_details(clip_id: str, details: ClipPostDetails, db: AsyncSession = Depends(get_db)):
    clip = await db.get(Clip, clip_id)
    if not clip:
        raise HTTPException(404, "Clip not found")
    clip.post_details_json = details.model_dump_json()
    await db.commit()
    return details


@router.get("/{clip_id}/activity")
async def clip_activity(clip_id: str, db: AsyncSession = Depends(get_db)):
    if not await db.get(Clip, clip_id):
        raise HTTPException(404, "Clip not found")
    jobs = await db.scalars(select(Job).where(Job.target_id == clip_id, Job.job_type == CLIP_RENDER_JOB)
                            .order_by(desc(Job.created_at)).limit(12))
    return [{"id": job.id, "status": job.status, "message": job.message,
             "started_at": job.created_at.isoformat() + "Z", "updated_at": job.updated_at.isoformat() + "Z"}
            for job in jobs]

@router.post("/{clip_id}/render", response_model=ClipResponse)
async def trigger_clip_render(
    clip_id: str,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    res = await db.execute(select(Clip).where(Clip.id == clip_id))
    clip = res.scalars().first()
    if not clip:
        raise HTTPException(status_code=404, detail="Clip not found")
    clip.status = "rendering"
    await db.commit()
    background_tasks.add_task(background_render_clip, clip.id)
    return format_clip_response(clip)

@router.put("/{clip_id}", response_model=ClipResponse)
async def update_clip(
    clip_id: str,
    req: ClipUpdateRequest,
    db: AsyncSession = Depends(get_db)
):
    res = await db.execute(select(Clip).where(Clip.id == clip_id))
    clip = res.scalars().first()
    if not clip:
        raise HTTPException(status_code=404, detail="Clip not found")
    
    if req.title is not None:
        clip.title = req.title
    if req.description is not None:
        clip.description = req.description
    if req.hook is not None:
        clip.hook = req.hook
    if req.cta is not None:
        clip.cta = req.cta
    if req.hashtags is not None:
        clip.hashtags_json = json.dumps(req.hashtags)
    if req.subtitle_style is not None:
        clip.subtitle_style = req.subtitle_style
    if req.music_track is not None:
        clip.music_track = req.music_track
    if req.music_volume is not None:
        clip.music_volume = req.music_volume
    if req.crop_mode is not None:
        clip.crop_mode = req.crop_mode
    if req.is_approved is not None:
        clip.is_approved = req.is_approved
        
    await db.commit()
    await db.refresh(clip)
    return format_clip_response(clip)

@router.post("/{clip_id}/approve", response_model=ClipResponse)
async def toggle_approve_clip(clip_id: str, db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(Clip).where(Clip.id == clip_id))
    clip = res.scalars().first()
    if not clip:
        raise HTTPException(status_code=404, detail="Clip not found")
    clip.is_approved = not clip.is_approved
    await db.commit()
    await db.refresh(clip)
    return format_clip_response(clip)

@router.get("/{clip_id}/stream")
async def stream_clip(clip_id: str, db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(Clip).where(Clip.id == clip_id))
    clip = res.scalars().first()
    if not clip or not clip.clip_path or not os.path.exists(clip.clip_path):
        raise HTTPException(status_code=404, detail="Rendered clip video not available")
    return FileResponse(clip.clip_path, media_type="video/mp4")

@router.get("/{clip_id}/thumbnail")
async def get_clip_thumbnail(clip_id: str, db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(Clip).where(Clip.id == clip_id))
    clip = res.scalars().first()
    if not clip or not clip.thumbnail_path or not os.path.exists(clip.thumbnail_path):
        raise HTTPException(status_code=404, detail="Thumbnail not available")
    return FileResponse(clip.thumbnail_path, media_type="image/jpeg")

@router.get("/{clip_id}/download")
async def download_clip(clip_id: str, db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(Clip).where(Clip.id == clip_id))
    clip = res.scalars().first()
    if not clip or not clip.clip_path or not os.path.exists(clip.clip_path):
        raise HTTPException(status_code=404, detail="Rendered clip not found")
    filename = re.sub(r'[<>:"/\\|?*\x00-\x1f]', "-", clip.title).strip(" .").replace(" ", "_")[:60] or "short"
    return FileResponse(
        clip.clip_path,
        media_type="video/mp4",
        filename=f"{filename}.mp4"
    )

@router.delete("/{clip_id}")
async def delete_clip(clip_id: str, db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(Clip).where(Clip.id == clip_id))
    clip = res.scalars().first()
    if not clip:
        raise HTTPException(status_code=404, detail="Clip not found")
    for p in [clip.clip_path, clip.thumbnail_path]:
        if p and os.path.exists(p):
            try:
                os.remove(p)
            except Exception:
                pass
    await db.delete(clip)
    await db.commit()
    return {"status": "deleted", "id": clip_id}
