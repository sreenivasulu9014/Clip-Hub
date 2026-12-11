import os
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from backend.database import get_db
from backend.models import Video, Clip, YouTubeUploadHistory
from backend.config import STORAGE_DIR

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])

@router.get("/overview")
async def get_overview(db: AsyncSession = Depends(get_db)):
    v_count = (await db.execute(select(func.count(Video.id)))).scalar() or 0
    c_count = (await db.execute(select(func.count(Clip.id)))).scalar() or 0
    app_count = (await db.execute(select(func.count(Clip.id)).where(Clip.is_approved == True))).scalar() or 0
    pub_count = (await db.execute(select(func.count(YouTubeUploadHistory.id)))).scalar() or 0

    # Calculate storage size
    total_bytes = 0
    for root, dirs, files in os.walk(STORAGE_DIR):
        for f in files:
            fp = os.path.join(root, f)
            total_bytes += os.path.getsize(fp)

    return {
        "total_videos": v_count,
        "total_clips": c_count,
        "total_approved": app_count,
        "total_published": pub_count,
        "storage_bytes": total_bytes,
        "storage_mb": round(total_bytes / (1024 * 1024), 2),
        "queue_active": 0
    }
