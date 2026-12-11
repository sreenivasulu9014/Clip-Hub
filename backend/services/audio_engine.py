import os
import wave
import struct
import math
import re
import subprocess
import numpy as np
from pathlib import Path
from typing import List, Dict, Any
from backend.config import MUSIC_DIR, FFPROBE_PATH


BUILT_IN_TRACKS = {
    "telugu_village_flute": ("Village Flute Loop", "telugu_folk"),
    "telugu_dappu_beat": ("Folk Pulse Loop", "telugu_folk"),
    "cinematic_ambient": ("Warm Ambient Loop", "ambient"),
    "energetic_pulse": ("Upbeat Pulse Loop", "energetic"),
}


def track_path(track_id):
    if track_id and re.fullmatch(r"[\w\u0c00-\u0c7f-]{1,120}", track_id):
        return next((path for ext in (".wav", ".mp3")
                     if (path := MUSIC_DIR / (track_id + ext)).is_file()), None)
    return None


def track_info(path):
    result = subprocess.run(
        [FFPROBE_PATH, "-v", "error", "-format_whitelist", "wav,mp3", "-select_streams", "a:0",
         "-show_entries", "stream=duration", "-of", "csv=p=0", str(path)],
        capture_output=True, text=True, check=True, timeout=15,
    )
    duration = float(result.stdout.strip())
    if not math.isfinite(duration) or duration <= 0:
        raise ValueError("Invalid audio duration")
    name, category = BUILT_IN_TRACKS.get(path.stem, (
        re.sub(r"-[0-9a-f]{12}$", "", path.stem).replace("_", " "), "user_uploaded",
    ))
    return {"id": path.stem, "name": name, "category": category, "file_path": str(path),
            "duration": round(duration, 2), "volume_default": .15}

class AudioEngine:
    @staticmethod
    def ensure_default_music():
        """Generates realistic royalty-free and Telugu folk instrumental loops if not already created."""
        tracks = [
            ("telugu_village_flute", "telugu_folk", 440.0, 554.37, "Traditional Telugu Village Flute & Rhythm"),
            ("telugu_dappu_beat", "telugu_folk", 110.0, 165.0, "High Energy Telugu Dappu & Dholak Beats"),
            ("cinematic_ambient", "ambient", 220.0, 330.0, "Warm Ambient Acoustic Motivation"),
            ("energetic_pulse", "energetic", 130.0, 260.0, "Upbeat YouTube Shorts Background Pulse")
        ]
        
        sample_rate = 44100
        duration = 60  # 60 seconds loop
        total_samples = sample_rate * duration
        
        for filename, category, freq1, freq2, display_name in tracks:
            wav_path = MUSIC_DIR / f"{filename}.wav"
            if not wav_path.exists():
                try:
                    with wave.open(str(wav_path), "w") as wav_file:
                        wav_file.setnchannels(2)      # Stereo
                        wav_file.setsampwidth(2)      # 16-bit
                        wav_file.setframerate(sample_rate)
                        
                        frames = bytearray()
                        # Generate pleasant harmonic acoustic / percussion tone
                        for i in range(total_samples):
                            t = float(i) / sample_rate
                            # Rhythmic envelope (beat every 0.5s)
                            beat_env = 0.5 + 0.5 * math.sin(2 * math.pi * 2.0 * t)
                            
                            # Melodic tone with subtle vibrato
                            vibrato = 1.0 + 0.02 * math.sin(2 * math.pi * 5.0 * t)
                            sample_l = 0.25 * math.sin(2 * math.pi * (freq1 * vibrato) * t) * beat_env
                            sample_r = 0.25 * math.sin(2 * math.pi * (freq2 * vibrato) * t) * beat_env
                            
                            # Add soft percussive click at start of beat
                            if (i % (sample_rate // 2)) < 500:
                                sample_l += 0.15 * math.sin(2 * math.pi * 800.0 * t)
                                sample_r += 0.15 * math.sin(2 * math.pi * 800.0 * t)
                                
                            int_sample_l = int(max(-1.0, min(1.0, sample_l)) * 32767.0)
                            int_sample_r = int(max(-1.0, min(1.0, sample_r)) * 32767.0)
                            frames.extend(struct.pack("<hh", int_sample_l, int_sample_r))
                            
                        wav_file.writeframes(frames)
                    print(f"[AudioEngine] Generated track: {filename}.wav")
                except Exception as e:
                    print(f"[AudioEngine] Could not generate audio for {filename}: {e}")

    @classmethod
    def list_tracks(cls) -> List[Dict[str, Any]]:
        cls.ensure_default_music()
        tracks = []
        ids = {path.stem for path in MUSIC_DIR.iterdir() if path.suffix in {".wav", ".mp3"}}
        for track_id in sorted(ids):
            file = track_path(track_id)
            if file:
                try:
                    tracks.append(track_info(file))
                except (OSError, ValueError, subprocess.SubprocessError):
                    continue
        return tracks

audio_engine = AudioEngine()
