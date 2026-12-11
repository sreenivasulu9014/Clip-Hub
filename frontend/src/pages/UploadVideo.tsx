import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { VideoItem } from '../types';
import { IconUpload, IconYoutube, IconVideo, IconTrash, IconSparkles } from '../components/Icons';

interface UploadVideoProps {
  onVideoSelected: (videoId: string) => void;
}

export const UploadVideo: React.FC<UploadVideoProps> = ({ onVideoSelected }) => {
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [downloadingYt, setDownloadingYt] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    loadVideos();
    const timer = window.setInterval(loadVideos, 4000);
    return () => window.clearInterval(timer);
  }, []);

  const loadVideos = async () => {
    try {
      const data = await api.getVideos();
      setVideos(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    setUploading(true);
    setMessage('Uploading and analyzing video...');

    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', file.name.replace(/\.[^/.]+$/, ""));

    try {
      const result = await api.uploadVideo(formData);
      setMessage(`Uploaded "${result.title}" successfully! Speech transcription started.`);
      await loadVideos();
    } catch (err: any) {
      setMessage(`Upload error: ${err.message}`);
    } finally {
      setUploading(false);
    }
  };

  const handleYouTubeDownload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!youtubeUrl || !authorized) return;

    setDownloadingYt(true);
    setMessage('Requesting the video from YouTube. You can keep using the studio while it downloads.');

    try {
      const result = await api.downloadYouTube(youtubeUrl, authorized);
      setMessage(`Downloaded "${result.title}" successfully! Processing underway.`);
      setYoutubeUrl('');
      setAuthorized(false);
      await loadVideos();
    } catch (err: any) {
      setMessage(`YouTube download error: ${err.message}`);
    } finally {
      setDownloadingYt(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this video?')) return;
    try {
      await api.deleteVideo(id);
      await loadVideos();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-8 max-w-5xl">
      <div>
        <h2 className="text-2xl font-extrabold text-white tracking-tight">Upload Long Videos</h2>
        <p className="text-xs text-slate-400 mt-1">
          Supports MP4, MOV, MKV, WebM and user-owned YouTube links. No files are uploaded to third parties.
        </p>
      </div>

      {message && (
        <div role="status" className="p-4 rounded-xl bg-brand-500/10 border border-brand-500/30 text-brand-300 text-xs font-semibold">
          {message}
        </div>
      )}

      {/* Upload Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Local File Upload */}
        <div className="bg-dark-900/60 border border-dashed border-slate-700 hover:border-brand-500/50 rounded-3xl p-8 text-center flex flex-col items-center justify-center transition group">
          <div className="w-16 h-16 rounded-2xl bg-brand-500/10 text-brand-500 flex items-center justify-center mb-4 group-hover:scale-105 transition">
            <IconUpload className="w-8 h-8" />
          </div>
          <h3 className="font-bold text-base text-white">Upload from Computer</h3>
          <p className="text-xs text-slate-400 mt-1 mb-4">
            Drag and drop or select video (MP4, MOV, WebM, MKV)
          </p>
          <label className="cursor-pointer px-5 py-2.5 bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-brand-500/20 transition">
            {uploading ? 'Processing File...' : 'Choose Video File'}
            <input
              type="file"
              accept="video/*"
              className="hidden"
              disabled={uploading}
              onChange={handleFileUpload}
            />
          </label>
        </div>

        {/* YouTube Downloader */}
        <div className="bg-dark-900/60 border border-slate-800 rounded-3xl p-8 flex flex-col justify-between">
          <div>
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mb-4">
              <IconYoutube className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-white">Import YouTube Video</h3>
            <p className="text-xs text-slate-400 mt-1">
              Paste a link to a video you own or have permission to download and edit. If YouTube blocks direct access, download the MP4 from <a href="https://studio.youtube.com/" target="_blank" rel="noreferrer" className="underline">YouTube Studio</a> and select it here.
            </p>
          </div>

          <form onSubmit={handleYouTubeDownload} className="space-y-3 mt-4">
            <input
              type="url"
              placeholder="https://www.youtube.com/watch?v=..."
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-white focus:outline-none focus:border-brand-500 transition"
              required
            />
            <label className="flex items-start gap-2 text-xs text-slate-300">
              <input type="checkbox" checked={authorized} onChange={(e) => setAuthorized(e.target.checked)} />
              I own this video or have permission to download and edit it.
            </label>
            <button
              type="submit"
              disabled={downloadingYt || !authorized}
              className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl transition flex items-center justify-center gap-2"
            >
              <IconYoutube className="w-4 h-4 text-rose-500" />
              {downloadingYt ? 'Importing from YouTube...' : 'Import Video'}
            </button>
          </form>
        </div>
      </div>

      {/* Uploaded Videos Table */}
      <div className="space-y-4">
        <h3 className="text-base font-bold text-white">Uploaded Video Library</h3>
        {videos.length === 0 ? (
          <p className="text-xs text-slate-500 italic">No videos uploaded yet.</p>
        ) : (
          <div className="space-y-3">
            {videos.map((vid) => (
              <div
                key={vid.id}
                className="bg-dark-900/60 border border-slate-800 rounded-2xl p-4 flex items-center justify-between hover:border-slate-700 transition"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center text-slate-400 font-bold text-xs">
                    <IconVideo className="w-6 h-6 text-brand-500" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-white">{vid.title}</h4>
                    <p className="text-[11px] text-slate-400">
                      Duration: {Math.round(vid.duration)}s • Resolution: {vid.width}x{vid.height} • FPS: {vid.fps}
                    </p>
                    {vid.error_message && <p className="mt-1 text-xs text-rose-300">{vid.error_message}</p>}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    vid.status === 'ready'
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : vid.status === 'transcribing'
                      ? 'bg-cyan-500/20 text-cyan-400 animate-pulse'
                      : 'bg-slate-800 text-slate-400'
                  }`}>
                    {vid.status.toUpperCase()}
                  </span>

                  <button
                    onClick={() => onVideoSelected(vid.id)}
                    disabled={vid.status === 'transcribing' || vid.status === 'analyzing'}
                    className="px-3.5 py-1.5 bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition"
                  >
                    <IconSparkles className="w-3.5 h-3.5" />
                    Generate Clips
                  </button>

                  <button
                    onClick={() => handleDelete(vid.id)}
                    className="p-1.5 text-slate-500 hover:text-rose-400 transition"
                  >
                    <IconTrash className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
