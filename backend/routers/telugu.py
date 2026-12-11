import json
import uuid
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from backend.database import get_db
from backend.models import Video, Clip
from backend.schemas import TeluguVillageShortRequest, ClipResponse
from backend.services.telugu_mode import telugu_service
from backend.routers.clips import format_clip_response, background_render_clip

router = APIRouter(prefix="/api/telugu", tags=["Telugu Village Shorts"])

@router.get("/presets")
async def get_telugu_presets():
    return telugu_service.get_presets()

@router.post("/generate", response_model=ClipResponse)
async def generate_telugu_short(
    req: TeluguVillageShortRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    # If video_id provided, use it, else pick the latest video
    if req.video_id:
        res = await db.execute(select(Video).where(Video.id == req.video_id))
        video = res.scalars().first()
    else:
        res = await db.execute(select(Video).order_by(Video.created_at.desc()))
        video = res.scalars().first()

    if not video:
        raise HTTPException(status_code=400, detail="No video available. Please upload a video first.")

    clip_id = str(uuid.uuid4())
    start_time = 0.0
    end_time = min(video.duration, float(req.clip_duration))

    title = f"{req.hook_text} - మన పల్లెటూరు #Shorts"
    description = (
        f"{title}\n\n"
        f"థీమ్: {req.theme}\n"
        "పల్లెటూరి పచ్చని వాతావరణం, రైతన్నల కష్టం, సంక్రాంతి సంబరాలు మరియు మన సంస్కృతి.\n\n"
        "లైక్ చేయండి, కామెంట్ చేయండి మరియు సబ్‌స్క్రైబ్ చేసుకోండి! 🌾🚜\n\n"
        "#TeluguVillage #Rythu #VillageLife #Shorts #TeluguShorts"
    )

    new_clip = Clip(
        id=clip_id,
        video_id=video.id,
        title=title,
        title_suggestions_json=json.dumps(telugu_service.TELUGU_HOOK_PRESETS),
        description=description,
        hook=req.hook_text,
        start_time=start_time,
        end_time=end_time,
        duration=round(end_time - start_time, 2),
        virality_score=94,
        score_breakdown_json=json.dumps({"hook_strength": 25, "pacing": 24, "emotional_density": 25, "narrative_structure": 20}),
        reason="Optimized Telugu Village Short theme with rich cultural resonance, authentic rural music, and high watch-time pacing.",
        hashtags_json=json.dumps(["#TeluguVillage", "#VillageLife", "#Palletooru", "#Rythu", "#TeluguShorts", "#Shorts"]),
        keywords_json=json.dumps(["telugu", "village", "farmer", "agriculture", "tractor", "culture"]),
        cta="లైక్ చేసి సబ్‌స్క్రైబ్ చేసుకోండి! 🌾",
        subtitle_style="telugu_village",
        music_track="telugu_village_flute",
        music_volume=0.18,
        crop_mode="smart_crop",
        status="candidate",
        is_approved=True
    )
    db.add(new_clip)
    await db.commit()
    await db.refresh(new_clip)

    background_tasks.add_task(background_render_clip, new_clip.id)
    return format_clip_response(new_clip)
