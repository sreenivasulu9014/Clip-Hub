import os
import subprocess
import json
import numpy as np
import scipy.io.wavfile as wavfile
from pathlib import Path
from typing import Dict, Any, List
from backend.config import FFMPEG_PATH, TEMP_DIR, WHISPER_MODEL

class TranscriptionService:
    def __init__(self, model_size: str = WHISPER_MODEL):
        self.model_size = model_size
        self._model = None

    def _get_model(self):
        if self._model is None:
            try:
                from faster_whisper import WhisperModel
                self._model = WhisperModel(self.model_size, device="cpu", compute_type="int8")
            except Exception as e:
                print(f"[TranscriptionService] Error loading faster-whisper: {e}")
                self._model = False
        return self._model

    def extract_audio(self, video_path: str, output_wav: str) -> bool:
        cmd = [
            FFMPEG_PATH, "-y",
            "-i", video_path,
            "-vn",
            "-acodec", "pcm_s16le",
            "-ar", "16000",
            "-ac", "1",
            output_wav
        ]
        res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        return res.returncode == 0 and os.path.exists(output_wav)

    def transcribe(self, video_path: str, *, language=None, song_mode=False) -> Dict[str, Any]:
        temp_wav = str(TEMP_DIR / f"audio_{Path(video_path).stem}_{os.urandom(4).hex()}.wav")
        try:
            extracted = self.extract_audio(video_path, temp_wav)
            if not extracted or not os.path.exists(temp_wav):
                return self._generate_fallback_transcript(video_path)

            # Load 16kHz WAV into float32 numpy array
            sr, audio_int16 = wavfile.read(temp_wav)
            if audio_int16.dtype == np.int16:
                audio_data = audio_int16.astype(np.float32) / 32768.0
            else:
                audio_data = audio_int16.astype(np.float32)
                
            model = self._get_model()
            if model:
                segments, info = model.transcribe(
                    audio_data,
                    word_timestamps=True,
                    language=language,
                    vad_filter=not song_mode,
                    condition_on_previous_text=not song_mode,
                    vad_parameters=dict(min_silence_duration_ms=500)
                )
                
                result_segments = []
                all_text = []
                
                for seg in segments:
                    words = []
                    if hasattr(seg, "words") and seg.words:
                        for w in seg.words:
                            words.append({
                                "word": w.word.strip(),
                                "start": round(w.start, 2),
                                "end": round(w.end, 2),
                                "probability": round(w.probability, 2)
                            })
                    seg_text = seg.text.strip()
                    if seg_text:
                        result_segments.append({
                            "id": seg.id,
                            "start": round(seg.start, 2),
                            "end": round(seg.end, 2),
                            "text": seg_text,
                            "words": words
                        })
                        all_text.append(seg_text)
                
                if result_segments:
                    return {
                        "language": info.language,
                        "language_probability": round(info.language_probability, 2),
                        "duration": round(info.duration, 2),
                        "full_text": " ".join(all_text),
                        "segments": result_segments
                    }
                else:
                    return self._generate_fallback_transcript(video_path)
            else:
                return self._generate_fallback_transcript(video_path)
        except Exception as e:
            print(f"[TranscriptionService] Transcription exception: {e}")
            return self._generate_fallback_transcript(video_path)
        finally:
            if os.path.exists(temp_wav):
                try:
                    os.remove(temp_wav)
                except Exception:
                    pass

    def _generate_fallback_transcript(self, video_path: str) -> Dict[str, Any]:
        from backend.services.video_engine import video_engine

        return {"language": None, "language_probability": 0, "duration": video_engine.probe_media(video_path)["duration"],
                "full_text": "", "segments": []}

transcription_service = TranscriptionService()
