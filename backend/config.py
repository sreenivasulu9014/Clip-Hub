import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parents[1]
load_dotenv(BASE_DIR / ".env")
HOSTED_STUDIO = os.getenv("VIRALCLIP_HOSTED") == "1" or os.getenv("RENDER") == "true"
STORAGE_DIR = Path(os.getenv("VIRALCLIP_STORAGE_DIR", str(BASE_DIR / "storage"))).resolve()
UPLOAD_DIR = STORAGE_DIR / "uploads"
CLIP_DIR = STORAGE_DIR / "clips"
THUMBNAIL_DIR = STORAGE_DIR / "thumbnails"
TEMP_DIR = STORAGE_DIR / "temp"
ASSETS_DIR = BASE_DIR / "backend" / "assets"
MUSIC_DIR = (STORAGE_DIR if HOSTED_STUDIO else ASSETS_DIR) / "music"
TEMPLATES_DIR = ASSETS_DIR / "templates"

for d in [STORAGE_DIR, UPLOAD_DIR, CLIP_DIR, THUMBNAIL_DIR, TEMP_DIR, ASSETS_DIR, MUSIC_DIR, TEMPLATES_DIR]:
    d.mkdir(parents=True, exist_ok=True)

FFMPEG_PATH = os.getenv("FFMPEG_PATH", "ffmpeg")
FFPROBE_PATH = os.getenv("FFPROBE_PATH", "ffprobe")

WHISPER_MODEL = os.getenv("WHISPER_MODEL", "base")
_prepared_model = BASE_DIR / ".runtime" / f"whisper-{WHISPER_MODEL}"
if (_prepared_model / "model.bin").is_file():
    WHISPER_MODEL = str(_prepared_model)
OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3:latest")

YOUTUBE_CLIENT_SECRETS_FILE = BASE_DIR / "client_secrets.json"
YOUTUBE_TOKEN_FILE = STORAGE_DIR / "youtube_token.json"

DEFAULT_SUBTITLE_STYLE = "hormozi"
TARGET_WIDTH = 1080
TARGET_HEIGHT = 1920
TARGET_FPS = 30
