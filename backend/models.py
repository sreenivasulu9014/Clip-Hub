import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, Float, Text, Boolean, DateTime, ForeignKey
from sqlalchemy.dialects.mysql import LONGTEXT
from backend.database import Base

def gen_uuid():
    return str(uuid.uuid4())

class Video(Base):
    __tablename__ = "videos"
    
    id = Column(String(36), primary_key=True, default=gen_uuid)
    title = Column(String(255), nullable=False)
    original_filename = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    file_size = Column(Integer, default=0)
    duration = Column(Float, default=0.0)
    width = Column(Integer, default=1920)
    height = Column(Integer, default=1080)
    fps = Column(Float, default=30.0)
    status = Column(String(50), default="uploaded")  # uploaded, transcribing, analyzing, ready, error
    transcript_json = Column(Text().with_variant(LONGTEXT, "mysql"), nullable=True)
    scenes_json = Column(Text().with_variant(LONGTEXT, "mysql"), nullable=True)
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class Clip(Base):
    __tablename__ = "clips"
    
    id = Column(String(36), primary_key=True, default=gen_uuid)
    video_id = Column(String(36), ForeignKey("videos.id"), nullable=False)
    title = Column(String(255), nullable=False)
    title_suggestions_json = Column(Text, nullable=True)
    layout_json = Column(Text, nullable=True)
    post_details_json = Column(Text, nullable=True)
    description = Column(Text, nullable=True)
    hook = Column(String(500), nullable=True)
    start_time = Column(Float, nullable=False)
    end_time = Column(Float, nullable=False)
    duration = Column(Float, nullable=False)
    virality_score = Column(Integer, default=85)     # 0 to 100
    score_breakdown_json = Column(Text, nullable=True)
    reason = Column(Text, nullable=True)
    hashtags_json = Column(Text, nullable=True)
    keywords_json = Column(Text, nullable=True)
    cta = Column(String(255), default="Subscribe for more!")
    subtitle_style = Column(String(50), default="hormozi")  # hormozi, clean, neon, telugu_village
    music_track = Column(String(100), nullable=True)
    music_volume = Column(Float, default=0.15)
    crop_mode = Column(String(50), default="smart_crop")    # smart_crop, blur_background, fit_center
    clip_path = Column(String(500), nullable=True)
    thumbnail_path = Column(String(500), nullable=True)
    status = Column(String(50), default="candidate")        # candidate, rendering, ready, error
    is_approved = Column(Boolean, default=False)
    is_published = Column(Boolean, default=False)
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class Job(Base):
    __tablename__ = "jobs"
    
    id = Column(String(36), primary_key=True, default=gen_uuid)
    job_type = Column(String(50), nullable=False)   # transcription, clipping, rendering, youtube_upload
    target_id = Column(String(36), nullable=False)  # video_id or clip_id
    status = Column(String(50), default="pending")  # pending, running, completed, failed
    progress = Column(Integer, default=0)           # 0 to 100
    message = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class MusicTrack(Base):
    __tablename__ = "music_tracks"
    
    id = Column(String(36), primary_key=True, default=gen_uuid)
    name = Column(String(255), nullable=False)
    category = Column(String(50), default="telugu_folk") # telugu_folk, energetic, ambient, cinematic
    file_path = Column(String(500), nullable=False)
    duration = Column(Float, default=60.0)
    volume_default = Column(Float, default=0.15)
    is_system = Column(Boolean, default=True)

class PublishingSchedule(Base):
    __tablename__ = "publishing_schedules"
    
    id = Column(String(36), primary_key=True, default=gen_uuid)
    clip_id = Column(String(36), ForeignKey("clips.id"), nullable=False)
    platform = Column(String(50), default="youtube_shorts")
    scheduled_time = Column(DateTime, nullable=False)
    status = Column(String(50), default="scheduled")  # scheduled, published, failed, cancelled
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class YouTubeAccount(Base):
    __tablename__ = "youtube_account"
    
    id = Column(String(36), primary_key=True, default=gen_uuid)
    channel_id = Column(String(100), nullable=True)
    channel_title = Column(String(255), nullable=True)
    channel_custom_url = Column(String(255), nullable=True)
    subscriber_count = Column(Integer, default=0)
    is_connected = Column(Boolean, default=False)
    connected_at = Column(DateTime, nullable=True)

class YouTubeUploadHistory(Base):
    __tablename__ = "youtube_upload_history"
    
    id = Column(String(36), primary_key=True, default=gen_uuid)
    clip_id = Column(String(36), ForeignKey("clips.id"), nullable=False)
    youtube_video_id = Column(String(100), nullable=True)
    youtube_url = Column(String(255), nullable=True)
    title = Column(String(255), nullable=False)
    privacy_status = Column(String(50), default="unlisted") # private, unlisted, public
    uploaded_at = Column(DateTime, default=datetime.utcnow)
    status = Column(String(50), default="success")          # success, failed
    error_message = Column(Text, nullable=True)
