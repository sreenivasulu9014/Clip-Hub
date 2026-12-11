import cv2
import numpy as np
from typing import Optional

class FaceTracker:
    def __init__(self):
        self.detector = None
        # FaceDetectorYN or fallback

    def analyze_crop_center(self, video_path: str, start_time: float, end_time: float, video_width: int) -> float:
        """
        Samples frames between start_time and end_time to determine the optimal horizontal center_x
        for 9:16 vertical cropping. Default is video_width / 2.
        """
        default_center = float(video_width / 2.0)
        if not video_path:
            return default_center

        try:
            cap = cv2.VideoCapture(video_path)
            if not cap.isOpened():
                return default_center

            fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
            total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
            
            start_frame = int(start_time * fps)
            end_frame = min(total_frames, int(end_time * fps))
            
            step = max(1, int(fps * 1.0)) # sample 1 frame per second
            centers = []
            
            prev_gray = None
            for f in range(start_frame, end_frame, step):
                cap.set(cv2.CAP_PROP_POS_FRAMES, f)
                ret, frame = cap.read()
                if not ret:
                    break
                
                # Use motion and center of energy to detect active speaker
                gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
                if prev_gray is not None:
                    diff = cv2.absdiff(gray, prev_gray)
                    # Threshold motion
                    _, thresh = cv2.threshold(diff, 25, 255, cv2.THRESH_BINARY)
                    moments = cv2.moments(thresh)
                    if moments["m00"] > 500:
                        cx = moments["m10"] / moments["m00"]
                        # Constrain within central 70% of video
                        if 0.15 * video_width <= cx <= 0.85 * video_width:
                            centers.append(cx)
                prev_gray = gray
                
            cap.release()
            
            if centers:
                return float(np.median(centers))
            return default_center
        except Exception as e:
            return default_center

face_tracker = FaceTracker()
