from fastapi import APIRouter
from backend.config import WHISPER_MODEL, OLLAMA_URL, OLLAMA_MODEL, FFMPEG_PATH, STORAGE_DIR
from backend.services.ai_clipper import ai_clipper
import shutil

router = APIRouter(prefix="/api/settings", tags=["Settings"])

@router.get("")
async def get_settings():
    ffmpeg_found = bool(shutil.which(FFMPEG_PATH))
    ollama_ok = ai_clipper._is_ollama_available()
    
    return {
        "whisper_model": WHISPER_MODEL,
        "ollama_url": OLLAMA_URL,
        "ollama_model": OLLAMA_MODEL,
        "ollama_available": ollama_ok,
        "ffmpeg_available": ffmpeg_found,
        "ffmpeg_path": FFMPEG_PATH,
        "storage_dir": str(STORAGE_DIR)
    }
