import os
from pathlib import Path
from typing import List, Dict, Any
from backend.config import TEMP_DIR
from backend.schemas import ClipLayout, timed_lyrics

class SubtitleEngine:
    STYLES = {
        "studio": {
            "name": "Spotlight", "fontname": "Arial Black", "fontsize": 28,
            "primary_colour": "&H00FFFFFF", "secondary_colour": "&H0079FBD2",
            "outline_colour": "&H0014130F", "back_colour": "&HA0000000",
            "bold": 1, "outline": 3, "shadow": 2, "alignment": 2, "margin_v": 200,
        },
        "ember": {
            "name": "Ember", "fontname": "Segoe UI", "fontsize": 26,
            "primary_colour": "&H00EDF5FF", "secondary_colour": "&H0065BCFF",
            "outline_colour": "&H00271914", "back_colour": "&H90000000",
            "bold": 1, "outline": 3, "shadow": 2, "alignment": 2, "margin_v": 200,
        },
        "hormozi": {
            "name": "Hormozi Bold",
            "fontname": "Arial Black",
            "fontsize": 28,
            "primary_colour": "&H00FFFFFF",      # Inactive: White
            "secondary_colour": "&H0000FFFF",    # Active: Bright Yellow
            "outline_colour": "&H00000000",      # Thick black outline
            "back_colour": "&H80000000",
            "bold": 1,
            "outline": 4,
            "shadow": 2,
            "alignment": 2,                      # Bottom center
            "margin_v": 180
        },
        "clean": {
            "name": "Clean Minimal",
            "fontname": "Segoe UI",
            "fontsize": 24,
            "primary_colour": "&H00FFFFFF",
            "secondary_colour": "&H0000E5FF",    # Light Amber
            "outline_colour": "&H00111111",
            "back_colour": "&H00000000",
            "bold": 1,
            "outline": 2,
            "shadow": 1,
            "alignment": 2,
            "margin_v": 160
        },
        "neon": {
            "name": "Neon Cyan & Magenta",
            "fontname": "Trebuchet MS",
            "fontsize": 26,
            "primary_colour": "&H00FFFF00",      # Cyan
            "secondary_colour": "&H00FF00FF",    # Magenta
            "outline_colour": "&H00000000",
            "back_colour": "&HAA000000",
            "bold": 1,
            "outline": 3,
            "shadow": 3,
            "alignment": 2,
            "margin_v": 190
        },
        "telugu_lyric": {
            "name": "Telugu Lyric Glow", "fontname": "Nirmala UI", "fontsize": 31,
            "primary_colour": "&H00EEF7FF", "secondary_colour": "&H0069E4FF",
            "outline_colour": "&H00271C21", "back_colour": "&H80000000",
            "bold": 1, "outline": 3, "shadow": 2, "alignment": 2, "margin_v": 200,
        },
        "telugu_village": {
            "name": "Telugu Village Gold",
            "fontname": "Nirmala UI",
            "fontsize": 28,
            "primary_colour": "&H00FFFFFF",
            "secondary_colour": "&H0000C8FF",    # Gold/Saffron highlight
            "outline_colour": "&H000B2B05",      # Deep rustic green outline
            "back_colour": "&H80000000",
            "bold": 1,
            "outline": 4,
            "shadow": 2,
            "alignment": 2,
            "margin_v": 180
        }
    }

    @staticmethod
    def format_ass_time(seconds: float) -> str:
        hours = int(seconds // 3600)
        minutes = int((seconds % 3600) // 60)
        secs = int(seconds % 60)
        centis = int(round((seconds - int(seconds)) * 100))
        if centis >= 100:
            centis = 99
        return f"{hours}:{minutes:02d}:{secs:02d}.{centis:02d}"

    @staticmethod
    def safe_text(value: str) -> str:
        return " ".join(value.split()).replace("\\", "＼").replace("{", "｛").replace("}", "｝")

    @classmethod
    def generate_ass(cls, words_data: List[Dict[str, Any]], clip_start: float, clip_end: float,
                     style_key: str = "hormozi", output_path: str = None, *,
                     layout: ClipLayout | None = None, title: str = "", hook: str = "") -> str:
        if not output_path:
            output_path = str(TEMP_DIR / f"subtitles_{os.urandom(4).hex()}.ass")

        style = cls.STYLES.get(style_key, cls.STYLES["hormozi"])
        lyrics = timed_lyrics(layout.lyrics) if layout and layout.caption.enabled else []
        has_telugu = any("\u0c00" <= char <= "\u0c7f" for char in (
            " ".join(str(word.get("word", "")) for word in words_data if word["end"] > clip_start and word["start"] < clip_end)
            + (layout.model_dump_json() if layout else "") + title + hook
        ))
        font = "Nirmala UI" if has_telugu else style["fontname"]

        header = f"""[Script Info]
Title: ViralClip Subtitles
ScriptType: v4.00+
WrapStyle: 0
ScaledBorderAndShadow: yes
PlayResX: 1080
PlayResY: 1920

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,{font},{style['fontsize'] * 2},{style['primary_colour']},{style['secondary_colour']},{style['outline_colour']},{style['back_colour']},{style['bold']},0,0,0,100,100,0,0,1,{style['outline'] * 2},{style['shadow'] * 2},{style['alignment']},60,60,{style['margin_v'] * 2},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
        # Filter words within the clip range
        clip_words = []
        for w in words_data if not lyrics and (not layout or layout.caption.enabled) else []:
            w_start = w.get("start", 0.0)
            w_end = w.get("end", 0.0)
            if w_end >= clip_start and w_start <= clip_end:
                # normalize relative to clip start
                rel_start = max(0.0, w_start - clip_start)
                rel_end = max(0.1, min(clip_end - clip_start, w_end - clip_start))
                clip_words.append({
                    "word": w.get("word", ""),
                    "start": rel_start,
                    "end": rel_end
                })

        events = []
        # Group words into chunks of 3-5 words for engaging on-screen cards
        chunk_size = 4
        for i in range(0, len(clip_words), chunk_size):
            chunk = clip_words[i:i + chunk_size]
            if not chunk:
                continue
            # Create a line for each active word highlighting it
            for active_idx, target_word in enumerate(chunk):
                w_start = cls.format_ass_time(target_word["start"])
                w_end = cls.format_ass_time(target_word["end"])
                
                parts = []
                for j, item in enumerate(chunk):
                    safe_word = cls.safe_text(item["word"])
                    w_text = safe_word.upper() if style_key == "hormozi" else safe_word
                    if j == active_idx:
                        # Highlighted in active accent color
                        parts.append(f"{{\\c{style['secondary_colour']}\\b1}}{w_text}{{\\c{style['primary_colour']}\\b0}}")
                    else:
                        parts.append(w_text)
                
                dialogue_text = " ".join(parts)
                if layout:
                    dialogue_text = rf"{{\an5\pos(540,{round(1920 * layout.caption.y / 100)})}}" + dialogue_text
                events.append(f"Dialogue: 0,{w_start},{w_end},Default,,0,0,0,,{dialogue_text}")

        if layout:
            duration = clip_end - clip_start
            for index, (start, text) in enumerate(lyrics):
                end = lyrics[index + 1][0] if index + 1 < len(lyrics) else duration
                if start >= duration:
                    break
                start_time = cls.format_ass_time(start)
                end_time = cls.format_ass_time(min(end, duration))
                tags = rf"{{\an5\pos(540,{round(1920 * layout.caption.y / 100)})\c{style['secondary_colour']}}}"
                events.append(f"Dialogue: 0,{start_time},{end_time},Default,,0,0,0,,{tags}{cls.safe_text(text)}")

            def overlay(text, layer, *, size, seconds=0, align="center", tilt=0):
                if not layer.enabled or not text.strip() or duration <= 0:
                    return
                x, anchor = {"left": (70, 4), "center": (540, 5), "right": (1010, 6)}[align]
                y = round(1920 * layer.y / 100)
                end = cls.format_ass_time(min(duration, seconds) if seconds else duration)
                tags = rf"{{\an{anchor}\pos({x},{y})\fs{size}\frz{-tilt}\bord3\shad1}}"
                events.append(f"Dialogue: 1,0:00:00.00,{end},Default,,0,0,0,,{tags}{cls.safe_text(text)}")

            overlay(layout.hook.text or hook, layout.hook, size=74, seconds=layout.hook.seconds, tilt=layout.hook.tilt)
            overlay(title, layout.title, size=57, seconds=layout.title.seconds, align=layout.title.align)
            overlay(layout.subtitle.text, layout.subtitle, size=42)
            if layout.action.enabled and layout.action.text.strip() and duration > 0:
                action = layout.action
                start = max(0, duration - 4) if action.timing == "closing" else 0
                end = min(4, duration) if action.timing == "opening" else duration
                symbol = {"play": "▶", "heart": "♥", "arrow": "➜", "none": ""}[action.icon]
                prefix = rf"{{\fnSegoe UI Symbol}}{symbol} {{\fn}}" if symbol else ""
                tags = rf"{{\an5\pos(540,{round(1920 * action.y / 100)})\fs50\bord5\shad2}}"
                events.append(
                    f"Dialogue: 2,{cls.format_ass_time(start)},{cls.format_ass_time(end)},Default,,0,0,0,,"
                    f"{tags}{prefix}{cls.safe_text(action.text)}"
                )

        with open(output_path, "w", encoding="utf-8") as f:
            f.write(header + "\n".join(events) + "\n")

        return output_path

subtitle_engine = SubtitleEngine()
