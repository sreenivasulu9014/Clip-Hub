from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from backend.database import get_db
from backend.models import Clip, YouTubeUploadHistory
from backend.schemas import YouTubePublishRequest
from backend.services.youtube_service import youtube_service

router = APIRouter(prefix="/api/youtube", tags=["YouTube"])

@router.get("/status")
async def get_status():
    return youtube_service.get_connection_status()

@router.post("/connect")
async def connect_account(channel_title: str = "My Shorts Studio"):
    return youtube_service.connect_account(channel_title=channel_title)

@router.post("/upload")
async def publish_short(req: YouTubePublishRequest, db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(Clip).where(Clip.id == req.clip_id))
    clip = res.scalars().first()
    if not clip:
        raise HTTPException(status_code=404, detail="Clip not found")
    if not clip.clip_path:
        raise HTTPException(status_code=400, detail="Clip must be rendered before publishing")
    if not clip.is_approved:
        # Require user approval to publish
        raise HTTPException(status_code=400, detail="User approval is required before publishing to YouTube")

    # Prevent duplicate publishing
    existing = await db.execute(select(YouTubeUploadHistory).where(YouTubeUploadHistory.clip_id == clip.id))
    if existing.scalars().first():
        raise HTTPException(status_code=400, detail="This clip has already been published to YouTube")

    result = youtube_service.upload_short(
        video_path=clip.clip_path,
        title=req.title,
        description=req.description,
        tags=req.tags,
        privacy_status=req.privacy_status
    )

    if result.get("status") == "success":
        history = YouTubeUploadHistory(
            clip_id=clip.id,
            youtube_video_id=result.get("video_id"),
            youtube_url=result.get("youtube_url"),
            title=req.title,
            privacy_status=req.privacy_status,
            status="success"
        )
        db.add(history)
        clip.is_published = True
        await db.commit()

    return result

@router.get("/history")
async def get_history(db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(YouTubeUploadHistory).order_by(desc(YouTubeUploadHistory.uploaded_at)))
    return res.scalars().all()
