import { VideoItem, ClipItem, ClipLayout, OverviewMetrics, MusicTrackItem, YouTubeStatus, PublishScheduleItem, UploadHistoryItem } from './types';

const API_BASE = '/api';

type PostExtras = { link?: string | null; comment?: string };
export type ClipPostDetails = {
  youtube: PostExtras & { title: string; description: string; hashtags: string[]; tags: string[] };
  instagram: PostExtras & { caption: string; hashtags: string[] };
};

type ClipActivity = { id: string; status: 'running' | 'completed' | 'failed'; message: string; started_at: string; updated_at: string };

export function withHashtags(text: string, hashtags: string[]) {
  return [text.trim(), hashtags.join(' ')].filter(Boolean).join('\n\n');
}

export type YouTubeBatch = {
  id: string;
  status: 'queued' | 'downloading' | 'transcribing' | 'selecting' | 'rendering' | 'completed' | 'failed';
  message: string;
  clip_ids: string[];
  source: Pick<VideoItem, 'id' | 'title'> | null;
};

async function checkedJson<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    const message = typeof data?.detail === 'string' ? data.detail
      : Array.isArray(data?.detail) && typeof data.detail[0]?.msg === 'string' ? data.detail[0].msg.replace(/^Value error, /, '')
      : 'The studio could not finish this request.';
    throw new Error(message);
  }
  return data;
}

export const api = {
  async getClipActivity(clipId: string) {
    return checkedJson<ClipActivity[]>(await fetch(`${API_BASE}/clips/${clipId}/activity`, { cache: 'no-store' }));
  },
  async getPostDetails(clipId: string) {
    return checkedJson<ClipPostDetails>(await fetch(`${API_BASE}/clips/${clipId}/post-details`));
  },
  async savePostDetails(clipId: string, details: ClipPostDetails) {
    return checkedJson<ClipPostDetails>(await fetch(`${API_BASE}/clips/${clipId}/post-details`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(details),
    }));
  },
  // Videos
  getVideos: async (): Promise<VideoItem[]> => {
    const res = await fetch(`${API_BASE}/videos`);
    return checkedJson(res);
  },
  getVideo: async (id: string) => {
    const res = await fetch(`${API_BASE}/videos/${id}`);
    return checkedJson<VideoItem>(res);
  },
  uploadVideo: async (formData: FormData): Promise<VideoItem> => {
    const res = await fetch(`${API_BASE}/videos/upload`, {
      method: 'POST',
      body: formData
    });
    return checkedJson(res);
  },
  downloadYouTube: async (url: string, authorized: boolean): Promise<VideoItem> => {
    const formData = new FormData();
    formData.append('url', url);
    formData.append('authorized', String(authorized));
    try {
      const res = await fetch(`${API_BASE}/videos/download-youtube`, {
        method: 'POST', body: formData, signal: AbortSignal.timeout(615_000)
      });
      return await checkedJson(res);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'TimeoutError') {
        throw new Error('YouTube import timed out. Download your video in YouTube Studio and upload the MP4.');
      }
      throw error;
    }
  },
  startYouTubeBatch: async (options: {url: string; authorized: boolean; duration: number; count: number; captions: string;
    start_seconds: number; window_seconds: number | null; layout?: ClipLayout; crop_mode?: string;
    song_mode?: boolean; gaming_mode?: boolean; language?: 'te'}) => {
    const res = await fetch(API_BASE + '/videos/youtube-batches', {
      method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(options),
    });
    return checkedJson<Pick<YouTubeBatch, 'id' | 'status' | 'message'>>(res);
  },
  getYouTubeBatch: async (id: string) => {
    const res = await fetch(API_BASE + '/videos/youtube-batches/' + encodeURIComponent(id), {cache: 'no-store'});
    return res.status === 404 ? null : checkedJson<YouTubeBatch>(res);
  },
  deleteVideo: async (id: string) => {
    const res = await fetch(`${API_BASE}/videos/${id}`, { method: 'DELETE' });
    return res.json();
  },

  // Clips
  uploadLogo: async (file: File) => {
    const body = new FormData();
    body.append('file', file);
    return checkedJson<{id: string}>(await fetch(API_BASE + '/clips/overlay-logo', {method:'POST', body}));
  },
  generateClips: async (params: {
    video_id: string;
    preset_durations: number[];
    target_count: number;
    virality_threshold: number;
    subtitle_style: string;
    crop_mode: string;
    background_music?: string;
    telugu_mode?: boolean;
    song_mode?: boolean;
    gaming_mode?: boolean;
    layout?: ClipLayout;
  }): Promise<ClipItem[]> => {
    const res = await fetch(`${API_BASE}/clips/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params)
    });
    return checkedJson(res);
  },
  getClips: async (videoId?: string, approvedOnly?: boolean): Promise<ClipItem[]> => {
    let url = `${API_BASE}/clips?`;
    if (videoId) url += `video_id=${videoId}&`;
    if (approvedOnly) url += `approved_only=true`;
    const res = await fetch(url);
    return checkedJson(res);
  },
  getClip: async (id: string): Promise<ClipItem> => {
    const res = await fetch(`${API_BASE}/clips/${id}`);
    return checkedJson(res);
  },
  renderClip: async (id: string): Promise<ClipItem> => {
    const res = await fetch(`${API_BASE}/clips/${id}/render`, { method: 'POST' });
    return checkedJson(res);
  },
  updateClip: async (id: string, data: any): Promise<ClipItem> => {
    const res = await fetch(`${API_BASE}/clips/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },
  toggleApprove: async (id: string): Promise<ClipItem> => {
    const res = await fetch(`${API_BASE}/clips/${id}/approve`, { method: 'POST' });
    return res.json();
  },
  deleteClip: async (id: string) => {
    const res = await fetch(`${API_BASE}/clips/${id}`, { method: 'DELETE' });
    return res.json();
  },

  // Editor
  trimAndRender: async (params: {
    clip_id: string;
    start_time: number;
    end_time: number;
    crop_mode: string;
    subtitle_style: string;
    music_track?: string;
    music_volume: number;
    layout?: ClipLayout;
    title?: string;
    hook?: string;
  }): Promise<ClipItem> => {
    const res = await fetch(`${API_BASE}/editor/trim-and-render`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params)
    });
    return checkedJson(res);
  },

  // Subtitles
  getSubtitleStyles: async () => {
    const res = await fetch(`${API_BASE}/subtitles/styles`);
    return res.json();
  },
  getClipSubtitles: async (clipId: string) => {
    const res = await fetch(`${API_BASE}/subtitles/${clipId}`);
    return res.json();
  },

  // Music
  getMusicTracks: async (): Promise<MusicTrackItem[]> => {
    const res = await fetch(`${API_BASE}/music/tracks`);
    return checkedJson(res);
  },
  async uploadMusic(file: File) {
    const body = new FormData();
    body.append('file', file);
    return checkedJson<MusicTrackItem>(await fetch(API_BASE + '/music/upload', { method: 'POST', body }));
  },

  // YouTube
  getYouTubeStatus: async (): Promise<YouTubeStatus> => {
    const res = await fetch(`${API_BASE}/youtube/status`);
    return res.json();
  },
  connectYouTube: async (title?: string) => {
    const res = await fetch(`${API_BASE}/youtube/connect?channel_title=${encodeURIComponent(title || 'My Shorts Studio')}`, {
      method: 'POST'
    });
    return res.json();
  },
  publishShort: async (params: {
    clip_id: string;
    title: string;
    description: string;
    tags: string[];
    privacy_status: string;
  }) => {
    const res = await fetch(`${API_BASE}/youtube/upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params)
    });
    return res.json();
  },
  getYouTubeHistory: async (): Promise<UploadHistoryItem[]> => {
    const res = await fetch(`${API_BASE}/youtube/history`);
    return res.json();
  },

  // Calendar
  getSchedules: async (): Promise<PublishScheduleItem[]> => {
    const res = await fetch(`${API_BASE}/calendar/schedules`);
    return res.json();
  },
  createSchedule: async (clip_id: string, scheduled_time: string) => {
    const res = await fetch(`${API_BASE}/calendar/schedule`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clip_id, scheduled_time, platform: 'youtube_shorts' })
    });
    return res.json();
  },
  cancelSchedule: async (id: string) => {
    const res = await fetch(`${API_BASE}/calendar/${id}`, { method: 'DELETE' });
    return res.json();
  },

  // Analytics
  getAnalytics: async (): Promise<OverviewMetrics> => {
    const res = await fetch(`${API_BASE}/analytics/overview`);
    return res.json();
  },

  // Telugu Mode
  getTeluguPresets: async () => {
    const res = await fetch(`${API_BASE}/telugu/presets`);
    return res.json();
  },
  generateTeluguShort: async (data: any): Promise<ClipItem> => {
    const res = await fetch(`${API_BASE}/telugu/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  // Settings
  getSettings: async () => {
    const res = await fetch(`${API_BASE}/settings`);
    return res.json();
  }
};
