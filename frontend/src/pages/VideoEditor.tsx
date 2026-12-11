import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { ClipItem, MusicTrackItem } from '../types';
import { IconScissors, IconPlay, IconCheck, IconSparkles, IconVideo } from '../components/Icons';
import { defaultLayout, LayoutControls } from '../components/LayoutControls';
import { ShapeOptions } from '../components/VideoShape';

interface VideoEditorProps {
  clipId?: string;
  onDone: () => void;
  onPostDetails: (clipId: string) => void;
}

export const VideoEditor: React.FC<VideoEditorProps> = ({ clipId, onDone, onPostDetails }) => {
  const [clip, setClip] = useState<ClipItem | null>(null);
  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(30);
  const [cropMode, setCropMode] = useState('smart_crop');
  const [subtitleStyle, setSubtitleStyle] = useState('hormozi');
  const [musicTrack, setMusicTrack] = useState('telugu_village_flute');
  const [tracks, setTracks] = useState<MusicTrackItem[]>([]);
  const [musicVolume, setMusicVolume] = useState(0.15);
  const [rendering, setRendering] = useState(false);
  const [title, setTitle] = useState('');
  const [hook, setHook] = useState('');
  const [layout, setLayout] = useState(defaultLayout);

  useEffect(() => {
    if (clipId) {
      loadClip(clipId);
    }
  }, [clipId]);
  useEffect(() => {
    api.getMusicTracks().then(setTracks).catch(() => {});
  }, []);

  const loadClip = async (id: string) => {
    try {
      const c = await api.getClip(id);
      setClip(c);
      setStartTime(c.start_time);
      setEndTime(c.end_time);
      setCropMode(c.crop_mode || 'smart_crop');
      setSubtitleStyle(c.subtitle_style || 'hormozi');
      setMusicTrack(c.music_track || '');
      setMusicVolume(c.music_volume ?? 0.15);
      setTitle(c.title);
      setHook(c.hook || '');
      setLayout(c.layout || defaultLayout);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSaveAndRender = async () => {
    if (!clip) return;
    setRendering(true);

    try {
      await api.trimAndRender({
        clip_id: clip.id,
        start_time: startTime,
        end_time: endTime,
        crop_mode: cropMode,
        subtitle_style: subtitleStyle,
        music_track: musicTrack,
        music_volume: musicVolume,
        title,
        hook,
        layout
      });

      alert('Short is rendering with your custom settings! Check Generated Clips in a few seconds.');
      onDone();
    } catch (e: any) {
      alert(`Render error: ${e.message}`);
    } finally {
      setRendering(false);
    }
  };

  if (!clip) {
    return (
      <div className="p-12 text-center text-slate-500">
        Please select a clip from the Generated Clips tab to open in the Shorts Editor.
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight">1080x1920 Shorts Editor</h2>
          <p className="text-xs text-slate-400 mt-1">
            Precision trim, vertical framing, subtitle highlights, and audio ducking.
          </p>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className="workbench-secondary" onClick={() => onPostDetails(clip.id)}>Post details</button>
          <button
            onClick={handleSaveAndRender}
            disabled={rendering}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-rose-600 text-white font-extrabold text-xs shadow-lg shadow-brand-500/20 hover:opacity-95 transition"
          >
            {rendering ? 'Rendering 9:16 MP4...' : 'Render High-Res Short'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Left Column: 9:16 Vertical Preview Frame */}
        <div className="md:col-span-5 flex flex-col items-center">
          <div className="w-[270px] h-[480px] bg-slate-950 rounded-3xl border-4 border-slate-800 shadow-2xl relative overflow-hidden flex flex-col justify-between p-4">
            {clip.clip_path ? (
              <video
                src={`/api/clips/${clip.id}/stream`}
                controls
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-b from-slate-900 to-black flex items-center justify-center p-6 text-center">
                <div className="space-y-2">
                  <IconVideo className="w-10 h-10 text-slate-600 mx-auto" />
                  <p className="text-xs text-slate-400 font-medium">9:16 Preview Frame</p>
                  <p className="text-[10px] text-slate-500">Render to see finalized burned animated subtitles & video crop</p>
                </div>
              </div>
            )}

          </div>
          <p className="text-[11px] text-slate-500 mt-2 font-mono">Output: 1080x1920 @ 30 FPS</p>
        </div>

        {/* Right Column: Controls */}
        <div className="md:col-span-7 space-y-6 bg-dark-900/60 border border-slate-800 rounded-3xl p-6">
          {/* Title & Hook */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Short Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Opening Hook Punchline</label>
              <input
                type="text"
                value={hook}
                onChange={(e) => setHook(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-amber-300"
              />
            </div>
          </div>

          <LayoutControls layout={layout} setLayout={setLayout} disabled={rendering} />
          <label className="source-label lyric-editor">Timed lyrics
            <textarea value={layout.lyrics || ''} maxLength={4000} rows={5} spellCheck={false}
              placeholder={'[00:00.00] కొత్త పాట మొదలైంది\n[00:04.50] మనసులో సంగీతం'}
              onChange={event => {
                const lyrics = event.target.value;
                setLayout(previous => ({ ...previous, lyrics }));
              }} />
            <small>Paste one line per timestamp, measured from the start of this clip. Turn on Caption to show these lines.</small>
          </label>

          {/* Timeline Trimmer */}
          <div className="space-y-3 p-4 rounded-2xl bg-slate-950 border border-slate-800/80">
            <div className="flex justify-between text-xs font-bold text-slate-300">
              <span>Timeline Range:</span>
              <span className="text-brand-400 font-mono">
                {startTime.toFixed(1)}s – {endTime.toFixed(1)}s ({Math.max(1, Math.round(endTime - startTime))}s duration)
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Start Time (seconds)</label>
                <input
                  type="number"
                  step="0.5"
                  value={startTime}
                  onChange={(e) => setStartTime(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">End Time (seconds)</label>
                <input
                  type="number"
                  step="0.5"
                  value={endTime}
                  onChange={(e) => setEndTime(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white"
                />
              </div>
            </div>
          </div>

          {/* Vertical Crop & Subtitle Settings */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Vertical Crop Strategy</label>
              <select
                value={cropMode}
                onChange={(e) => setCropMode(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              >
                <ShapeOptions />
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Subtitle Animation Style</label>
              <select
                value={subtitleStyle}
                onChange={(e) => setSubtitleStyle(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              >
                <option value="studio">Spotlight</option>
                <option value="hormozi">Punch</option>
                <option value="ember">Ember</option>
                <option value="clean">Clean Minimalist</option>
                <option value="neon">Neon Cyan Glow</option>
                <option value="telugu_village">Telugu Village Traditional</option>
                <option value="telugu_lyric">Telugu Lyric Glow</option>
              </select>
            </div>
          </div>

          {/* Background Music & Audio Ducking */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Background Audio</label>
              <select
                value={musicTrack}
                onChange={(e) => setMusicTrack(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              >
                <option value="">No added music</option>
                {musicTrack && !tracks.some(track => track.id === musicTrack) && <option value={musicTrack}>{musicTrack}</option>}
                {tracks.map(track => <option key={track.id} value={track.id}>{track.name}</option>)}
              </select>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold text-slate-300 mb-1">
                <span>Music Volume:</span>
                <span className="text-brand-400">{Math.round(musicVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={0.5}
                step={0.05}
                value={musicVolume}
                onChange={(e) => setMusicVolume(Number(e.target.value))}
                className="w-full accent-brand-500 mt-2"
              />
              <span className="text-[10px] text-slate-500">Controls the added track’s volume.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
