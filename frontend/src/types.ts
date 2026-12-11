export interface VideoItem {
  id: string;
  title: string;
  original_filename: string;
  file_path: string;
  file_size: number;
  duration: number;
  width: number;
  height: number;
  fps: number;
  status: 'uploaded' | 'transcribing' | 'analyzing' | 'ready' | 'error';
  created_at: string;
  error_message?: string;
}

export type OverlayAlign = 'left' | 'center' | 'right';
export type OverlayTime = 0 | 3 | 5;
export type Placement = { enabled: boolean; y: number };
export type ClipLayout = {
  caption: Placement;
  hook: Placement & { seconds: OverlayTime; tilt: number; text: string };
  title: Placement & { seconds: OverlayTime; align: OverlayAlign };
  subtitle: Placement & { text: string };
  logo: Placement & { align: OverlayAlign; id: string | null };
  action: Placement & { text: string; icon: 'play' | 'heart' | 'arrow' | 'none'; timing: 'opening' | 'closing' | 'full' };
  lyrics?: string;
};

export interface ClipItem {
  id: string;
  video_id: string;
  title: string;
  title_suggestions: string[];
  description?: string;
  hook?: string;
  start_time: number;
  end_time: number;
  duration: number;
  virality_score: number;
  score_breakdown: Record<string, number>;
  reason?: string;
  hashtags: string[];
  keywords: string[];
  cta: string;
  subtitle_style: string;
  music_track?: string;
  music_volume: number;
  crop_mode: string;
  clip_path?: string;
  thumbnail_path?: string;
  status: 'candidate' | 'rendering' | 'ready' | 'error';
  error_message?: string;
  layout?: ClipLayout | null;
  is_approved: boolean;
  is_published: boolean;
  created_at: string;
}

export interface OverviewMetrics {
  total_videos: number;
  total_clips: number;
  total_approved: number;
  total_published: number;
  storage_bytes: number;
  storage_mb: number;
  queue_active: number;
}

export interface MusicTrackItem {
  id: string;
  name: string;
  category: string;
  file_path: string;
  duration: number;
  volume_default: number;
}

export interface YouTubeStatus {
  is_connected: boolean;
  channel_title?: string;
  channel_id?: string;
  subscriber_count: number;
  connected_at?: string;
}

export interface PublishScheduleItem {
  id: string;
  clip_id: string;
  clip_title: string;
  platform: string;
  scheduled_time: string;
  status: string;
  error_message?: string;
}

export interface UploadHistoryItem {
  id: string;
  clip_id: string;
  youtube_video_id: string;
  youtube_url: string;
  title: string;
  privacy_status: string;
  uploaded_at: string;
  status: string;
}
