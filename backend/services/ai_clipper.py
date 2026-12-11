import math
import re
import subprocess
from bisect import bisect_left

import numpy as np

from backend.config import FFMPEG_PATH


OPENING_WORDS = re.compile(
    r"\b(how|why|imagine|first|never|found|finally|because|surprise|wait|watch|secret|mistake)\b|"
    r"ఎందుకు|ఎలా|చూడండి|మొదట", re.I,
)
SENTENCE_END = re.compile(r"[.!?…।][\"'”’)]*$")
ACTION_WORDS = re.compile(
    r"\b(jump(?:s|ed|ing)?|chase[sd]?|crash(?:ed|es)?|race[sd]?|gunfire|shoot(?:ing)?|"
    r"explosion|explode[sd]?|police|escape[sd]?|wreck|fight(?:ing)?|getaway|ramp)\b", re.I,
)


def visual_signal(path, duration, *, sparse=False):
    """Sample the source at a bounded rate without retaining full-size frames."""
    if not path or duration <= 0:
        return 1, np.array([]), np.array([])
    step = max(1.0, duration / 2400)
    decode = ["-skip_frame", "nokey"] if sparse else []
    try:
        result = subprocess.run(
            [FFMPEG_PATH, "-v", "error", "-nostdin", "-threads", "2", *decode, "-i", path,
             "-map", "0:V:0", "-an", "-sn", "-dn", "-filter_threads", "2",
             "-vf", f"fps={1 / step:.8f},scale=96:54:flags=area,format=gray",
             "-t", str(duration), "-frames:v", "2400", "-c:v", "rawvideo", "-threads", "1", "-f", "rawvideo", "-"],
            capture_output=True, check=True, timeout=90,
        )
        image_count = len(result.stdout) // (96 * 54)
        if image_count < 2:
            return step, np.array([]), np.array([])
        frames = np.frombuffer(result.stdout, dtype=np.uint8).reshape((-1, 54, 96))[:, 5:-5, 6:-6]
        changes = np.mean(np.abs(np.diff(frames.astype(np.int16), axis=0)), axis=(1, 2)) / 255
        visibility = np.mean(frames > 17, axis=(1, 2))
        return step, changes, visibility
    except (OSError, ValueError, subprocess.SubprocessError):
        return step, np.array([]), np.array([])


def sentence_edges(segments):
    starts, ends = [], []
    previous_end = None
    previous_text = ""
    for segment in segments:
        start, end, value = segment["start"], segment["end"], segment["text"]
        words = segment.get("words") or [{"start": start, "end": end, "word": value}]
        for word in words:
            if previous_end is None or word["start"] - previous_end >= .45 or SENTENCE_END.search(previous_text):
                starts.append(word["start"])
                if previous_end is not None:
                    ends.append(previous_end)
            previous_end, previous_text = word["end"], word["word"].strip()
    if previous_end is not None:
        ends.append(previous_end)
    return sorted(set(starts)), sorted(set(ends))


def music_energy(path, duration):
    step = max(.5, duration / 2400)
    try:
        pcm = subprocess.run(
            [FFMPEG_PATH, "-v", "error", "-nostdin", "-i", path, "-vn", "-ac", "1",
             "-ar", "2000", "-t", str(duration), "-f", "s16le", "-"],
            capture_output=True, check=True, timeout=90,
        )
        samples = np.frombuffer(pcm.stdout, dtype="<i2")
        frame = max(1, round(step * 2000))
        usable = len(samples) // frame * frame
        rms = np.sqrt(np.mean(samples[:usable].reshape((-1, frame)).astype(np.float32) ** 2, axis=1))
        if not len(rms) or float(np.max(rms)) < 20:
            return step, np.array([])
        ceiling = max(20, float(np.percentile(rms, 92)))
        return step, np.clip(rms / ceiling, 0, 1)
    except (OSError, ValueError, subprocess.SubprocessError):
        return step, np.array([])


def nearest(edges, time, margin):
    index = bisect_left(edges, time)
    choices = edges[max(0, index - 1):index + 1]
    value = min(choices, key=lambda item: abs(item - time), default=None)
    return value if value is not None and abs(value - time) <= margin else None


def display_time(seconds):
    seconds = int(seconds)
    hours, rest = divmod(seconds, 3600)
    minutes, seconds = divmod(rest, 60)
    return f"{hours}:{minutes:02d}:{seconds:02d}" if hours else f"{minutes}:{seconds:02d}"


def metadata(source_title, opening, transcript, time, telugu):
    name = re.split(r"\s+\|\s+|\s+\[\d+:", source_title, maxsplit=1)[0].strip()[:64] or "Video"
    timestamp = display_time(time)
    phrase = re.split(r"(?<=[.!?…。।])\s+", opening.strip(), maxsplit=1)[0]
    excerpt = " ".join(phrase.split()[:12]).strip(" ,.;:") if len(phrase.split()) >= 4 else ""
    title = f"{name} · {timestamp}"
    alternates = [title, f"{name} — Highlight at {timestamp}", f"{name} | Short clip"]
    if excerpt:
        alternates.append(excerpt[:100])
    description = transcript[:800] or f"An excerpt from {name} at {timestamp}."
    keywords = list(dict.fromkeys(re.findall(r"[^\W\d_]{4,}", (name + " " + transcript).lower())))[:8]
    return {
        "title": title, "title_suggestions": alternates, "description": description,
        "hook": excerpt[:85], "hashtags": ["#Shorts", "#TeluguShorts"] if telugu else ["#Shorts"],
        "keywords": keywords,
        "cta": "నచ్చితే లైక్ చేయండి!" if telugu else "What stood out to you?",
    }


class AIClipper:
    @staticmethod
    def analyze_segments_for_clips(segments, video_duration, preset_durations, target_count, telugu_mode=False,
                                   video_path=None, source_title="Video", minimum_score=0, song_mode=False,
                                   gaming_mode=False):
        if not math.isfinite(video_duration) or video_duration <= 0:
            return []
        clean = []
        for segment in segments:
            text = str(segment.get("text", "")).strip()
            start, end = segment.get("start", 0), segment.get("end", 0)
            words = segment.get("words", [])
            if text and 0 <= start < end <= video_duration + 1 and (
                not words or np.mean([word.get("probability", .75) for word in words]) >= .42
            ):
                clean.append(segment)
        clean.sort(key=lambda item: item["start"])
        speech_starts = [segment["start"] for segment in clean]
        openings, endings = ([s["start"] for s in clean], sorted(s["end"] for s in clean)) if song_mode else sentence_edges(clean)
        gaming_mode = gaming_mode and not song_mode
        audio_step, energy = music_energy(video_path, video_duration) if (song_mode or gaming_mode) and video_path else (1., np.array([]))
        step, changes, visible = visual_signal(video_path, video_duration, sparse=video_duration > 1200)
        cut_threshold = max(.115, float(np.percentile(changes, 82))) if len(changes) else .115
        visual_starts = [max(0, index * step - .5) for index, value in enumerate(changes) if value >= cut_threshold]
        action_starts = [max(0., segment["start"] - 3) for segment in clean
                         if gaming_mode and ACTION_WORDS.search(segment["text"])]
        candidates = {}

        for target in set(preset_durations):
            length = min(target, video_duration)
            full_source = length == video_duration
            stride = max(2., length / 5, video_duration / 2500)
            limit = max(0., video_duration - length)
            proposed = {0., limit, *openings, *visual_starts, *action_starts,
                        *[index * stride for index in range(math.ceil(limit / stride))]}
            for proposal in ({0.} if full_source else proposed):
                if proposal > video_duration - length * .76 + .001:
                    continue
                speech_start = nearest(openings, proposal, .12 if full_source else min(2., length * .13))
                start = proposal if full_source or speech_start is None else speech_start
                aim = min(start + length, video_duration)
                speech_end = nearest(endings, aim, .12 if full_source else min(3., length * .18))
                end = min(video_duration, speech_end + .09) if not full_source and speech_end is not None else aim
                if end - start < length * .73:
                    continue
                key = (round(start, 2), round(end, 2))
                if key in candidates:
                    continue
                first = max(0, bisect_left(speech_starts, start) - 1)
                last = bisect_left(speech_starts, end)
                inside = [s for s in clean[first:last] if s["end"] > start]
                text = " ".join(s["text"] for s in inside)
                opening = " ".join(s["text"] for s in inside if s["start"] < start + 5)
                begin, finish = max(0, int(start / step)), math.ceil(end / step)
                motion = changes[begin:finish]
                light = visible[begin:finish]
                movement = float(np.mean(motion)) if len(motion) else 0.
                first_motion = float(np.mean(motion[:max(1, math.ceil(3 / step))])) if len(motion) else 0.
                scene_count = int(np.count_nonzero(motion >= cut_threshold))
                word_rate = len(text.split()) / (end - start)
                scores = {
                    "opening": min(22, round(first_motion * 95) + min(12, 4 * len(OPENING_WORDS.findall(opening)))),
                    "visual_activity": min(30, round(movement * 128) + min(14, 2 * scene_count)),
                    "speech_pacing": min(18, round(word_rate * 9)),
                    "clip_boundaries": (6 if speech_start is not None else 0) + (8 if speech_end is not None else 0),
                    "visible_footage": round(float(np.mean(light)) * 14) if len(light) else 4,
                }
                labels = []
                if scene_count:
                    labels.append(f"{scene_count} strong visual changes")
                elif movement >= .025:
                    labels.append("visible movement")
                if OPENING_WORDS.search(opening):
                    labels.append("spoken opening cue")
                if scores["clip_boundaries"] == 14:
                    labels.append("speech boundaries at both ends")
                if word_rate >= 1.2:
                    labels.append("steady dialogue")
                if gaming_mode:
                    section = energy[int(start / audio_step):math.ceil(end / audio_step)]
                    peak = float(np.percentile(section, 90)) if len(section) else 0.
                    cues = len({cue.lower() for cue in ACTION_WORDS.findall(text)})
                    scores = {
                        "gameplay_motion": min(40, round(movement * 165) + min(14, scene_count * 2)),
                        "opening_motion": min(20, round(first_motion * 140)),
                        "audio_peaks": round(peak * 13),
                        "action_cues": min(17, cues * 7),
                        "visible_footage": scores["visible_footage"] * 10 // 14,
                    }
                    labels = []
                    if scores["gameplay_motion"] > 14:
                        labels.append("strong gameplay movement")
                    if peak > .68:
                        labels.append("prominent audio peaks")
                    if cues:
                        labels.append("action cues in the transcript")
                if song_mode:
                    section = energy[int(start / audio_step):math.ceil(end / audio_step)]
                    first_beats = section[:max(1, math.ceil(3 / audio_step))]
                    body = float(np.mean(section)) if len(section) else 0.
                    lead = float(np.mean(first_beats)) if len(first_beats) else 0.
                    scores = {
                        "music_energy": round(body * 45), "strong_start": round(lead * 23),
                        "lyric_boundaries": (8 if speech_start is not None else 0) + (8 if speech_end is not None else 0),
                        "visual_activity": min(16, round(movement * 105)),
                    }
                    labels = []
                    if body >= .72:
                        labels.append("sustained music energy")
                    if lead >= .72:
                        labels.append("strong opening audio")
                    if scores["lyric_boundaries"] == 16:
                        labels.append("aligned with detected lyric phrases")
                score = sum(scores.values())
                if score < minimum_score:
                    continue
                candidates[key] = (score, scores, labels, opening, text)

        selected = []
        for (start, end), (score, metrics, labels, opening, text) in sorted(
            candidates.items(), key=lambda entry: (-entry[1][0], entry[0][0])
        ):
            if end <= start or any(
                max(0, min(end, other["end_time"]) - max(start, other["start_time"]))
                / min(end - start, other["duration"]) > .35 for other in selected
            ):
                continue
            details = metadata(source_title, "" if song_mode else opening, "" if song_mode else text, start, telugu_mode)
            if song_mode:
                details["description"] = f"Music highlight from {source_title[:120]} at {display_time(start)}."
                details["hashtags"].append("#MusicShorts")
            if gaming_mode:
                details["hashtags"].append("#GamingClips")
            selected.append({
                **details,
                "start_time": start, "end_time": end, "duration": round(end - start, 2),
                "virality_score": score, "score_breakdown": metrics,
                "reason": ", ".join(labels).capitalize() + "." if labels else "A timed highlight from this source.",
            })
            if len(selected) == target_count:
                break
        return selected


ai_clipper = AIClipper()
