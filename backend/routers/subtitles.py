import json
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from backend.database import get_db
from backend.models import Clip, Video
from backend.services.subtitle_engine import subtitle_engine

router = APIRouter(prefix="/api/subtitles", tags=["Subtitles"])

class SubtitleUpdateRequest(BaseModel):
    words: List[Dict[str, Any]]

@router.get("/styles")
async def get_styles():
    return subtitle_engine.STYLES

@router.get("/{clip_id}")
async def get_clip_subtitles(clip_id: str, db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(Clip).where(Clip.id == clip_id))
    clip = res.scalars().first()
    if not clip:
        raise HTTPException(status_code=404, detail="Clip not found")
        
    res_v = await db.execute(select(Video).where(Video.id == clip.video_id))
    video = res_v.scalars().first()
    if not video or not video.transcript_json:
        return {"words": [], "style": clip.subtitle_style}

    transcript = json.loads(video.transcript_json)
    clip_words = []
    for seg in transcript.get("segments", []):
        for w in seg.get("words", []):
            if w.get("end", 0) >= clip.start_time and w.get("start", 0) <= clip.end_time:
                clip_words.append(w)

    return {
        "words": clip_words,
        "style": clip.subtitle_style,
        "clip_id": clip.id,
        "start_time": clip.start_time,
        "end_time": clip.end_time
    }
