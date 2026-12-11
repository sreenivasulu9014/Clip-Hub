import os
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from typing import Optional
from backend.config import THUMBNAIL_DIR, FFMPEG_PATH

class ThumbnailEngine:
    @staticmethod
    def generate_thumbnail(
        video_path: str,
        timestamp: float,
        hook_text: str,
        output_path: Optional[str] = None
    ) -> str:
        if not output_path:
            output_path = str(THUMBNAIL_DIR / f"thumb_{os.urandom(4).hex()}.jpg")
            
        # 1. Extract high quality frame using ffmpeg
        frame_raw = output_path.replace(".jpg", "_raw.jpg")
        import subprocess
        cmd = [
            FFMPEG_PATH, "-y",
            "-ss", str(max(0.0, timestamp)),
            "-i", video_path,
            "-vframes", "1",
            "-q:v", "2",
            frame_raw
        ]
        res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        
        target_img_path = frame_raw if (res.returncode == 0 and os.path.exists(frame_raw)) else None
        
        # 2. Compose vertical 1080x1920 thumbnail card with high-impact text overlay
        try:
            if target_img_path and os.path.exists(target_img_path):
                img = Image.open(target_img_path)
            else:
                img = Image.new("RGB", (1080, 1920), color=(15, 23, 42))
                
            # Resize / crop to 1080x1920
            w, h = img.size
            target_w, target_h = 1080, 1920
            ratio = max(target_w / w, target_h / h)
            new_w, new_h = int(w * ratio), int(h * ratio)
            img = img.resize((new_w, new_h), Image.Resampling.LANCZOS)
            
            # Center crop
            left = (new_w - target_w) // 2
            top = (new_h - target_h) // 2
            img = img.crop((left, top, left + target_w, top + target_h))
            
            draw = ImageDraw.Draw(img)
            
            # Draw gradient / dark translucent banner at top and center for punchy contrast
            overlay = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
            overlay_draw = ImageDraw.Draw(overlay)
            
            # Top banner
            overlay_draw.rectangle([0, 120, target_w, 420], fill=(0, 0, 0, 200))
            # Bottom banner
            overlay_draw.rectangle([0, target_h - 280, target_w, target_h - 100], fill=(220, 38, 38, 220)) # Red CTA
            
            img = Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")
            draw = ImageDraw.Draw(img)
            
            # Simple fallback font rendering
            font = ImageFont.load_default()
            
            # Top hook text
            clean_hook = (hook_text or "VIRAL MOMENT").upper()
            words = clean_hook.split()
            line1 = " ".join(words[:4])
            line2 = " ".join(words[4:]) if len(words) > 4 else ""
            
            draw.text((60, 180), line1, fill=(250, 204, 21), font=font) # Bright yellow
            if line2:
                draw.text((60, 260), line2, fill=(255, 255, 255), font=font)
                
            # CTA text
            draw.text((60, target_h - 220), "WATCH FULL SHORT ->", fill=(255, 255, 255), font=font)
            
            img.save(output_path, "JPEG", quality=95)
            return output_path
        except Exception as e:
            print(f"[ThumbnailEngine] Error composing thumbnail: {e}")
            if target_img_path and os.path.exists(target_img_path):
                return target_img_path
            return output_path
        finally:
            if target_img_path and os.path.exists(target_img_path) and target_img_path != output_path:
                try:
                    os.remove(target_img_path)
                except Exception:
                    pass

thumbnail_engine = ThumbnailEngine()
