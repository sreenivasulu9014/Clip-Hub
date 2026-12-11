import json
import math
import os
import shutil
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from typing import Any, Dict, Optional

from backend.config import CLIP_DIR, FFMPEG_PATH, FFPROBE_PATH, TARGET_FPS, TARGET_HEIGHT, TARGET_WIDTH

INSETS = {"tall": (920, 1226), "square": (920, 920), "wide": (920, 518)}


class VideoEngine:
    @staticmethod
    def probe_media(file_path: str) -> Dict[str, Any]:
        try:
            result = subprocess.run(
                [FFPROBE_PATH, "-v", "error", "-format_whitelist", "mov,mp4,m4a,3gp,3g2,mj2,matroska,webm",
                 "-show_format", "-show_streams", "-of", "json", file_path],
                capture_output=True, encoding="utf-8", errors="replace", check=True, timeout=30,
            )
            data = json.loads(result.stdout)
            streams = data["streams"]
            video = next(stream for stream in streams if stream["codec_type"] == "video"
                         and not stream.get("disposition", {}).get("attached_pic"))
            duration = float(data["format"]["duration"])
            if not math.isfinite(duration) or duration <= 0:
                raise ValueError
            numerator, denominator = video.get("r_frame_rate", "30/1").split("/")
            sound = next((stream for stream in streams if stream["codec_type"] == "audio"), None)
            audio_end = duration
            if sound:
                try:
                    audio_end = (float(sound.get("start_time", 0)) + float(sound["duration"])
                                 - float(video.get("start_time", 0)))
                except (ValueError, KeyError, TypeError):
                    pass
            return {"duration": duration, "width": video["width"], "height": video["height"],
                    "fps": float(numerator) / max(1, float(denominator)),
                    "size": Path(file_path).stat().st_size, "video_index": video["index"],
                    "has_audio": sound is not None, "audio_end": audio_end}
        except (OSError, ValueError, KeyError, StopIteration, subprocess.SubprocessError) as error:
            raise RuntimeError("FFprobe couldn't read a playable video. Check the source file and FFmpeg installation.") from error

    @classmethod
    def render_clip(
        cls, source_path: str, start_time: float, end_time: float, crop_mode: str = "smart_crop",
        crop_center_x: Optional[float] = None, ass_subtitle_path: Optional[str] = None,
        music_path: Optional[str] = None, music_volume: float = 0.15, output_path: Optional[str] = None,
        logo_path: Optional[Path] = None, logo_layout=None,
    ) -> str:
        info = cls.probe_media(source_path)
        duration = min(end_time, info["duration"]) - start_time
        if not math.isfinite(duration) or duration <= 0:
            raise RuntimeError("Clip timestamps are outside the source video.")
        output = Path(output_path or CLIP_DIR / f"clip_{os.urandom(4).hex()}.mp4").resolve()
        size = f"{TARGET_WIDTH}:{TARGET_HEIGHT}"
        label = f"[0:{info['video_index']}]"
        if crop_mode == "fit_center":
            vf = f"{label}scale={size}:force_original_aspect_ratio=decrease,pad={size}:(ow-iw)/2:(oh-ih)/2[framed]"
        elif crop_mode in INSETS:
            width, height = INSETS[crop_mode]
            inset = f"{width}:{height}"
            vf = (f"{label}scale={inset}:force_original_aspect_ratio=increase,crop={inset},"
                  f"pad={size}:(ow-iw)/2:(oh-ih)/2:color=0x101713[framed]")
        elif crop_mode in {"blur_background", "gameplay_fit"}:
            treatment = ",eq=brightness=-0.20:saturation=0.70" if crop_mode == "gameplay_fit" else ""
            placement = "0.36" if crop_mode == "gameplay_fit" else "0.5"
            vf = (f"{label}split[back][front];[back]scale={size}:force_original_aspect_ratio=increase,"
                  f"crop={size},boxblur=20:5{treatment}[bg];"
                  f"[front]scale={size}:force_original_aspect_ratio=decrease:force_divisible_by=2[fg];"
                  f"[bg][fg]overlay=(W-w)/2:(H-h)*{placement}[framed]")
        else:
            center = .5 if crop_center_x is None else max(0, min(1, crop_center_x / info["width"]))
            vf = (f"{label}scale={size}:force_original_aspect_ratio=increase,"
                  f"crop={size}:'clip(iw*{center:.5f}-ow/2,0,iw-ow)':(ih-oh)/2[framed]")

        with TemporaryDirectory(dir=output.parent, prefix="render-") as scratch:
            working = Path(scratch)
            subtitles = ""
            if ass_subtitle_path and Path(ass_subtitle_path).is_file():
                shutil.copyfile(ass_subtitle_path, working / "captions.ass")
                subtitles = ",ass=captions.ass"
            vf += f";[framed]setsar=1,fps={TARGET_FPS}{subtitles}"
            vf += "[captioned]" if logo_path else "[video]"

            args = ["-ss", str(start_time), "-i", str(Path(source_path).resolve())]
            filters = [vf]
            maps = ["-map", "[video]"]
            has_music = bool(music_path and Path(music_path).is_file())
            source_audio = info["has_audio"] and start_time < info["audio_end"] - .03
            if has_music:
                args += ["-stream_loop", "-1", "-i", str(Path(music_path).resolve())]
                volume = max(0., min(1., music_volume))
                if source_audio:
                    filters.append(f"[1:a]volume={volume}[bg];[0:a][bg]amix=inputs=2:duration=first:normalize=0,"
                                   "loudnorm=I=-16:TP=-1.5:LRA=11[audio]")
                else:
                    filters.append(f"[1:a]volume={volume}[audio]")
                maps += ["-map", "[audio]"]
            elif source_audio:
                filters.append("[0:a]loudnorm=I=-16:TP=-1.5:LRA=11[audio]")
                maps += ["-map", "[audio]"]
            if logo_path:
                args += ["-i", str(logo_path)]
                logo_index = 2 if has_music else 1
                logo_size = round(TARGET_WIDTH * .16)
                positions = {"left": "W*.065", "center": "(W-w)/2", "right": "W*.935-w"}
                x = positions[logo_layout.align]
                filters.append(f"[{logo_index}:v]scale={logo_size}:{logo_size}:force_original_aspect_ratio=decrease,"
                               f"format=rgba[logo];[captioned][logo]overlay=x='{x}':"
                               f"y='clip(H*{logo_layout.y / 100}-h/2,0,H-h)':eof_action=repeat[video]")

            result = subprocess.run(
                [FFMPEG_PATH, "-hide_banner", "-loglevel", "error", "-nostdin", "-y", *args,
                 "-filter_complex_threads", "2", "-filter_complex", ";".join(filters), *maps,
                 "-t", str(duration), "-c:v", "libx264", "-threads", "3", "-preset", "veryfast", "-crf", "22",
                 "-pix_fmt", "yuv420p", "-c:a", "aac", "-ar", "48000", "-movflags", "+faststart", "output.mp4"],
                cwd=working, capture_output=True, encoding="utf-8", errors="replace",
            )
            temporary = working / "output.mp4"
            if result.returncode or not temporary.is_file() or not temporary.stat().st_size:
                raise RuntimeError(f"FFmpeg could not render the Short. {result.stderr.strip()[-800:]}")
            temporary.replace(output)
        return str(output)


video_engine = VideoEngine()
