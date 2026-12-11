from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from pydantic import BaseModel, Field
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from backend.database import get_db
from backend.models import Clip, Video
from backend.routers.clips import format_clip_response, background_render_clip, validate_layout
from backend.schemas import ClipLayout, timed_lyrics

router = APIRouter(prefix="/api/editor", tags=["Editor"])

class TrimAndRenderRequest(BaseModel):
    clip_id: str
    start_time: float
    end_time: float
    crop_mode: str = "smart_crop"
    subtitle_style: str = "hormozi"
    music_track: Optional[str] = None
    music_volume: float = 0.15
    layout: ClipLayout | None = None
    title: str | None = Field(default=None, max_length=255)
    hook: str | None = Field(default=None, max_length=500)

@router.post("/trim-and-render")
async def trim_and_render(
    req: TrimAndRenderRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    validate_layout(req.layout)
    res = await db.execute(select(Clip).where(Clip.id == req.clip_id))
    clip = res.scalars().first()
    if not clip:
        raise HTTPException(status_code=404, detail="Clip not found")
    if req.layout and any(start >= req.end_time - req.start_time for start, _ in timed_lyrics(req.layout.lyrics)):
        raise HTTPException(422, "Each lyric timestamp must fit inside the trimmed clip.")

    clip.start_time = req.start_time
    clip.end_time = req.end_time
    clip.duration = round(req.end_time - req.start_time, 2)
    clip.crop_mode = req.crop_mode
    clip.subtitle_style = req.subtitle_style
    clip.music_track = req.music_track
    clip.music_volume = req.music_volume
    if req.layout is not None:
        clip.layout_json = req.layout.stored_json()
    if req.title is not None:
        clip.title = req.title
    if req.hook is not None:
        clip.hook = req.hook
    clip.status = "rendering"

    await db.commit()
    await db.refresh(clip)

    background_tasks.add_task(background_render_clip, clip.id)
    return format_clip_response(clip)
