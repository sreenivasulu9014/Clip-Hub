import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { ShapeOptions } from '../components/VideoShape';
import { VideoItem, ClipItem, MusicTrackItem } from '../types';
import { IconSparkles, IconVideo, IconCheck } from '../components/Icons';

interface ClipGeneratorProps {
  initialVideoId?: string;
  onClipsGenerated: () => void;
}

export const ClipGenerator: React.FC<ClipGeneratorProps> = ({ initialVideoId, onClipsGenerated }) => {
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [selectedVideoId, setSelectedVideoId] = useState(initialVideoId || '');
  const [clipCount, setClipCount] = useState(8);
  const [viralityThreshold, setViralityThreshold] = useState(35);
  const [durations, setDurations] = useState<number[]>([15, 30, 45, 60]);
  const [subtitleStyle, setSubtitleStyle] = useState('hormozi');
  const [cropMode, setCropMode] = useState('smart_crop');
  const [musicTrack, setMusicTrack] = useState('');
  const [musicTracks, setMusicTracks] = useState<MusicTrackItem[]>([]);
  const [songMode, setSongMode] = useState(false);
  const [teluguMode, setTeluguMode] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generatedClips, setGeneratedClips] = useState<ClipItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadVideos();
    api.getMusicTracks().then(setMusicTracks).catch(() => {});
  }, []);

  const loadVideos = async () => {
    try {
      const v = await api.getVideos();
      setVideos(v);
      if (!selectedVideoId && v.length > 0) {
        setSelectedVideoId(v[0].id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const toggleDuration = (dur: number) => {
    if (durations.includes(dur)) {
      if (durations.length > 1) setDurations(durations.filter((d) => d !== dur));
    } else {
      setDurations([...durations, dur].sort((a, b) => a - b));
    }
  };

  const handleGenerate = async () => {
    if (!selectedVideoId) return;
    setGenerating(true);
    setError(null);

    try {
      const clips = await api.generateClips({
        video_id: selectedVideoId,
        preset_durations: durations,
        target_count: clipCount,
        virality_threshold: viralityThreshold,
        subtitle_style: subtitleStyle,
        crop_mode: cropMode,
        background_music: musicTrack,
        telugu_mode: teluguMode,
        song_mode: songMode,
      });
      setGeneratedClips(clips);
      onClipsGenerated();
    } catch (err: any) {
      setError(err.message || 'Generation failed');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h2 className="text-2xl font-extrabold text-white tracking-tight">AI Automatic Clip Generator</h2>
        <p className="text-xs text-slate-400 mt-1">
          Analyzes conversational peaks, strong opening hooks, emotional spikes, and formats vertical 9:16 Shorts.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold">
          {error}
        </div>
      )}

      <div className="bg-dark-900/60 border border-slate-800 rounded-3xl p-6 space-y-6">
        {/* Select Video */}
        <div>
          <label className="block text-xs font-bold text-slate-300 mb-2">Select Source Video or Song</label>
          <select
            value={selectedVideoId}
            onChange={(e) => setSelectedVideoId(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-brand-500"
          >
            {videos.map((v) => (
              <option key={v.id} value={v.id}>
                {v.title} ({Math.round(v.duration)}s)
              </option>
            ))}
          </select>
        </div>

        {/* Telugu Village Mode Toggle */}
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between">
          <div>
            <h4 className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
              🌾 Specialized Telugu Village Shorts Mode
            </h4>
            <p className="text-[11px] text-amber-200/70 mt-0.5">
              Optimized for village lifestyle, agriculture, farmers, red tractors, paddy fields, and folk music.
            </p>
          </div>
          <button
            onClick={() => setTeluguMode(!teluguMode)}
            className={`px-4 py-1.5 rounded-xl font-bold text-xs transition ${
              teluguMode
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/30'
                : 'bg-slate-800 text-slate-400'
            }`}
          >
            {teluguMode ? 'ACTIVE' : 'OFF'}
          </button>
        </div>

        {/* Clip Durations */}
        <div>
          <label className="block text-xs font-bold text-slate-300 mb-2">Target Clip Durations</label>
          <div className="flex gap-3">
            {[15, 30, 45, 60].map((dur) => (
              <button
                key={dur}
                type="button"
                onClick={() => toggleDuration(dur)}
                className={`px-4 py-2 rounded-xl text-xs font-bold border transition ${
                  durations.includes(dur)
                    ? 'bg-brand-500/20 border-brand-500 text-brand-400'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                {dur} Seconds
              </button>
            ))}
          </div>
        </div>

        {/* Target Clip Count & Virality Threshold */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <div className="flex justify-between text-xs font-bold text-slate-300 mb-2">
              <span>Target Candidate Clips:</span>
              <span className="text-brand-400">{clipCount} clips</span>
            </div>
            <input
              type="range"
              min={1}
              max={20}
              value={clipCount}
              onChange={(e) => setClipCount(Number(e.target.value))}
              className="w-full accent-brand-500"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-bold text-slate-300 mb-2">
              <span>Minimum highlight score</span>
              <span className="text-brand-400">{viralityThreshold}+ Score</span>
            </div>
            <input
              type="range"
              min={0}
              max={90}
              value={viralityThreshold}
              onChange={(e) => setViralityThreshold(Number(e.target.value))}
              className="w-full accent-brand-500"
            />
          </div>
        </div>

        {/* Framing & Subtitle Style */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-2">Vertical Crop Mode</label>
            <select
              value={cropMode}
              onChange={(e) => setCropMode(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
            >
              <ShapeOptions />
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-2">Subtitle Template</label>
            <select
              value={subtitleStyle}
              onChange={(e) => setSubtitleStyle(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
            >
              <option value="studio">Spotlight</option>
              <option value="hormozi">Punch</option>
              <option value="ember">Ember</option>
              <option value="clean">Clean Minimalist</option>
              <option value="neon">Neon Cyan & Magenta</option>
              <option value="telugu_village">Telugu Folk Gold</option>
              <option value="telugu_lyric">Telugu Lyric Glow</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-2">Background Music</label>
            <select
              value={musicTrack}
              onChange={(e) => setMusicTrack(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
            >
              <option value="">No added music</option>
              {musicTracks.map(track => <option key={track.id} value={track.id}>{track.name}</option>)}
            </select>
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-300">
          <input type="checkbox" checked={songMode} onChange={event => setSongMode(event.target.checked)} />
          Rank music and lyric highlights
        </label>

        {/* Action Button */}
        <button
          onClick={handleGenerate}
          disabled={generating || !selectedVideoId}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-brand-600 via-rose-600 to-amber-600 text-white font-extrabold text-sm shadow-xl shadow-brand-500/25 hover:opacity-95 transition flex items-center justify-center gap-2"
        >
          <IconSparkles className="w-5 h-5" />
          {generating ? 'Analyzing Video & Generating Candidates...' : 'Generate Viral Candidate Clips Now'}
        </button>
      </div>

      {/* Generated preview if any */}
      {generatedClips.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-base font-bold text-white">Generated Candidate Clips ({generatedClips.length})</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {generatedClips.map((clip) => (
              <div key={clip.id} className="p-4 rounded-2xl bg-dark-900 border border-slate-800 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-brand-500/20 text-brand-400">
                    Highlight score {clip.virality_score}/100
                  </span>
                  <span className="text-xs font-mono text-slate-400">{clip.duration}s</span>
                </div>
                <h4 className="text-xs font-bold text-white">{clip.title}</h4>
                <p className="text-[11px] text-slate-400 line-clamp-2">{clip.hook}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
