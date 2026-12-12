from pathlib import Path

from sqlalchemy import delete
from sqlalchemy.ext.asyncio import AsyncSession

from backend.models import Clip, PublishingSchedule, YouTubeUploadHistory


async def delete_clip_records(db: AsyncSession, clips: list[Clip]) -> list[str]:
    if not clips:
        return []

    paths = [path for clip in clips for path in (clip.clip_path, clip.thumbnail_path) if path]
    ids = [clip.id for clip in clips]
    await db.execute(delete(PublishingSchedule).where(PublishingSchedule.clip_id.in_(ids)))
    await db.execute(delete(YouTubeUploadHistory).where(YouTubeUploadHistory.clip_id.in_(ids)))
    await db.execute(delete(Clip).where(Clip.id.in_(ids)))
    return paths


def remove_media_files(paths: list[str]) -> None:
    for path in paths:
        try:
            Path(path).unlink(missing_ok=True)
        except OSError:
            pass
