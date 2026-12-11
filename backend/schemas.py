import re
from pydantic import BaseModel, Field, HttpUrl, field_validator
from typing import Annotated, List, Optional, Dict, Any, Literal
from datetime import datetime

class VideoResponse(BaseModel):
    id: str
    title: str
    original_filename: str
    file_path: str
    file_size: int
    duration: float
    width: int
    height: int
    fps: float
    status: str
    created_at: datetime
    error_message: Optional[str] = None

class OverlayPlacement(BaseModel):
    enabled: bool = False
    y: int = Field(default=50, ge=8, le=90)


class TimedOverlay(OverlayPlacement):
    seconds: Literal[0, 3, 5] = 3


class HookOverlay(TimedOverlay):
    tilt: int = Field(default=0, ge=-25, le=25)
    text: str = Field(default="", max_length=140)


class TitleOverlay(TimedOverlay):
    align: Literal["left", "center", "right"] = "center"


class SubtitleOverlay(OverlayPlacement):
    text: str = Field(default="", max_length=120)


class LogoOverlay(OverlayPlacement):
    align: Literal["left", "center", "right"] = "right"
    id: str | None = Field(default=None, pattern=r"^[a-f0-9]{32}$")


class ActionOverlay(OverlayPlacement):
    text: str = Field(default="Subscribe for more", max_length=48)
    icon: Literal["play", "heart", "arrow", "none"] = "play"
    timing: Literal["opening", "closing", "full"] = "closing"


def timed_lyrics(value: str):
    cues = []
    for line in value.splitlines():
        if not line.strip():
            continue
        match = re.fullmatch(r"\[(\d{1,2}):([0-5]\d)(?:\.(\d{1,3}))?\]\s*(\S.*)", line.strip())
        if not match:
            raise ValueError("Use one lyric per line, starting with [00:03.50].")
        minute, second, fraction, text = match.groups()
        time = int(minute) * 60 + int(second) + float("0." + (fraction or "0"))
        if cues and time <= cues[-1][0]:
            raise ValueError("Put lyric timestamps in increasing order.")
        cues.append((time, text))
    return cues


class ClipLayout(BaseModel):
    caption: OverlayPlacement = Field(default_factory=lambda: OverlayPlacement(enabled=True, y=76))
    hook: HookOverlay = Field(default_factory=lambda: HookOverlay(y=16))
    title: TitleOverlay = Field(default_factory=lambda: TitleOverlay(y=34))
    subtitle: SubtitleOverlay = Field(default_factory=lambda: SubtitleOverlay(y=47))
    logo: LogoOverlay = Field(default_factory=lambda: LogoOverlay(y=12))
    action: ActionOverlay = Field(default_factory=lambda: ActionOverlay(y=84))
    lyrics: str = Field(default="", max_length=4000)

    def stored_json(self):
        excluded = set()
        if not self.lyrics:
            excluded.add("lyrics")
        if self.action == ActionOverlay(y=84):
            excluded.add("action")
        return self.model_dump_json(exclude=excluded)

    @field_validator("lyrics")
    @classmethod
    def validate_lyrics(cls, value: str):
        timed_lyrics(value)
        return value


class ClipGenerateRequest(BaseModel):
    video_id: str
    preset_durations: List[int] = Field(default=[15, 30, 45, 60])
    target_count: int = Field(default=8, ge=1, le=20)
    virality_threshold: int = Field(default=35, ge=0, le=100)
    subtitle_style: str = "hormozi"
    crop_mode: str = "smart_crop"
    background_music: Optional[str] = "telugu_flute_rhythm"
    telugu_mode: bool = False
    song_mode: bool = False
    gaming_mode: bool = False
    layout: ClipLayout | None = None

PostTag = Annotated[str, Field(max_length=80)]


class PostExtras(BaseModel):
    link: HttpUrl | None = None
    comment: str = Field(default="", max_length=1000)


class YouTubePostDetails(PostExtras):
    title: str = Field(min_length=1, max_length=100, pattern=r"\S")
    description: str = Field(max_length=4000)
    hashtags: list[PostTag] = Field(max_length=12)
    tags: list[PostTag] = Field(max_length=20)


class InstagramPostDetails(PostExtras):
    caption: str = Field(max_length=1800)
    hashtags: list[PostTag] = Field(max_length=5)


class ClipPostDetails(BaseModel):
    youtube: YouTubePostDetails
    instagram: InstagramPostDetails


class ClipResponse(BaseModel):
    id: str
    video_id: str
    title: str
    title_suggestions: List[str] = []
    description: Optional[str] = None
    hook: Optional[str] = None
    start_time: float
    end_time: float
    duration: float
    virality_score: int
    score_breakdown: Dict[str, Any] = {}
    reason: Optional[str] = None
    hashtags: List[str] = []
    keywords: List[str] = []
    cta: str
    subtitle_style: str
    music_track: Optional[str] = None
    music_volume: float
    crop_mode: str
    clip_path: Optional[str] = None
    thumbnail_path: Optional[str] = None
    status: str
    error_message: Optional[str] = None
    layout: ClipLayout | None = None
    is_approved: bool
    is_published: bool
    created_at: datetime

class ClipUpdateRequest(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    hook: Optional[str] = None
    cta: Optional[str] = None
    hashtags: Optional[List[str]] = None
    subtitle_style: Optional[str] = None
    music_track: Optional[str] = None
    music_volume: Optional[float] = None
    crop_mode: Optional[str] = None
    is_approved: Optional[bool] = None

class JobResponse(BaseModel):
    id: str
    job_type: str
    target_id: str
    status: str
    progress: int
    message: Optional[str] = None

class YouTubePublishRequest(BaseModel):
    clip_id: str
    title: str
    description: str
    tags: List[str] = []
    privacy_status: Literal["private", "unlisted", "public"] = "private"
    schedule_time: Optional[datetime] = None

class ScheduleCreateRequest(BaseModel):
    clip_id: str
    platform: str = "youtube_shorts"
    scheduled_time: datetime

class TeluguVillageShortRequest(BaseModel):
    theme: str = "Telugu Village Lifestyle & Farming"
    hook_text: str = "పల్లెటూరి అందాలు & రైతన్న కష్టం"
    include_folk_music: bool = True
    music_style: str = "dappu_flute"
    subtitles: bool = True
    subtitle_style: str = "telugu_village"
    video_id: Optional[str] = None
    clip_duration: int = 30

class SettingsResponse(BaseModel):
    whisper_model: str
    ollama_url: str
    ollama_model: str
    ollama_available: bool
    ffmpeg_available: bool
    ffmpeg_path: str
    storage_dir: str
    total_videos: int
    total_clips: int
    total_approved: int
    total_published: int
    storage_bytes: int
