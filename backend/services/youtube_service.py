import json
import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

from backend.config import YOUTUBE_TOKEN_FILE

LOGGER = logging.getLogger(__name__)
MANUAL_UPLOAD = "YouTube publishing requires an authorized channel. Download the MP4 and upload it in YouTube Studio."


class YouTubeService:
    @staticmethod
    def _credentials() -> dict | None:
        try:
            data = json.loads(YOUTUBE_TOKEN_FILE.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return None
        required = ("refresh_token", "client_id", "client_secret", "channel_id")
        if not isinstance(data, dict) or not all(isinstance(data.get(key), str) and data[key].strip() for key in required):
            return None
        return data

    def get_connection_status(self) -> dict:
        data = self._credentials()
        return {
            "is_connected": data is not None,
            "channel_title": data.get("channel_title") if data else None,
            "channel_id": data["channel_id"] if data else None,
            "subscriber_count": 0,
        }

    def connect_account(self, channel_title: str = "", channel_id: Optional[str] = None) -> dict:
        return {"status": "setup_required", "message": MANUAL_UPLOAD}

    def upload_short(
        self, video_path: str, title: str, description: str, tags: list, privacy_status: str = "private"
    ) -> dict:
        data = self._credentials()
        if not data:
            return {"status": "setup_required", "message": MANUAL_UPLOAD}
        if not Path(video_path).is_file():
            return {"status": "error", "message": "The clip file is missing. Render the clip again."}

        from google.oauth2.credentials import Credentials
        from googleapiclient.discovery import build
        from googleapiclient.http import MediaFileUpload

        credentials = Credentials(
            token=None,
            refresh_token=data["refresh_token"],
            token_uri="https://oauth2.googleapis.com/token",
            client_id=data["client_id"],
            client_secret=data["client_secret"],
        )
        try:
            with build("youtube", "v3", credentials=credentials) as youtube:
                channels = youtube.channels().list(part="id", mine=True).execute()
                if not any(channel.get("id") == data["channel_id"] for channel in channels.get("items", [])):
                    return {"status": "error", "message": "The OAuth credentials belong to a different YouTube channel."}
                response = youtube.videos().insert(
                    part="snippet,status",
                    body={
                        "snippet": {"title": title[:100], "description": description, "tags": tags, "categoryId": "22"},
                        "status": {"privacyStatus": privacy_status, "selfDeclaredMadeForKids": False},
                    },
                    media_body=MediaFileUpload(video_path, mimetype="video/mp4", resumable=True),
                ).execute()
        except Exception as exc:
            LOGGER.warning("YouTube upload failed: %s", type(exc).__name__)
            return {"status": "error", "message": "YouTube did not confirm the upload. Check YouTube Studio before retrying."}

        video_id = response.get("id")
        if not video_id:
            return {"status": "error", "message": "YouTube did not return a video ID. Check YouTube Studio before retrying."}
        return {
            "status": "success",
            "video_id": video_id,
            "youtube_url": f"https://www.youtube.com/shorts/{video_id}",
            "title": title,
            "privacy_status": privacy_status,
            "published_at": datetime.now(timezone.utc).isoformat(),
        }


youtube_service = YouTubeService()
