from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from backend.database import get_db
from backend.models import PublishingSchedule, Clip
from backend.schemas import ScheduleCreateRequest

router = APIRouter(prefix="/api/calendar", tags=["Calendar"])

@router.get("/schedules")
async def list_schedules(db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(PublishingSchedule).order_by(PublishingSchedule.scheduled_time))
    schedules = res.scalars().all()
    out = []
    for s in schedules:
        clip_res = await db.execute(select(Clip).where(Clip.id == s.clip_id))
        clip = clip_res.scalars().first()
        out.append({
            "id": s.id,
            "clip_id": s.clip_id,
            "clip_title": clip.title if clip else "Untitled Short",
            "platform": s.platform,
            "scheduled_time": s.scheduled_time,
            "status": s.status,
            "error_message": s.error_message
        })
    return out

@router.post("/schedule")
async def create_schedule(req: ScheduleCreateRequest, db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(Clip).where(Clip.id == req.clip_id))
    clip = res.scalars().first()
    if not clip:
        raise HTTPException(status_code=404, detail="Clip not found")

    new_schedule = PublishingSchedule(
        clip_id=req.clip_id,
        platform=req.platform,
        scheduled_time=req.scheduled_time,
        status="scheduled"
    )
    db.add(new_schedule)
    await db.commit()
    await db.refresh(new_schedule)
    return new_schedule

@router.delete("/{schedule_id}")
async def cancel_schedule(schedule_id: str, db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(PublishingSchedule).where(PublishingSchedule.id == schedule_id))
    sched = res.scalars().first()
    if not sched:
        raise HTTPException(status_code=404, detail="Schedule not found")
    await db.delete(sched)
    await db.commit()
    return {"status": "cancelled", "id": schedule_id}
