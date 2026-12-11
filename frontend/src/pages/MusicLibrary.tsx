import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { MusicTrackItem } from '../types';
import { IconMusic, IconPlay } from '../components/Icons';

export const MusicLibrary: React.FC<{ onStartSong: () => void }> = ({ onStartSong }) => {
  const [tracks, setTracks] = useState<MusicTrackItem[]>([]);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadTracks();
  }, []);

  const loadTracks = async () => {
    try {
      const data = await api.getMusicTracks();
      setTracks(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The music library could not load.');
    }
  };

  async function addTrack(file?: File) {
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const saved = await api.uploadMusic(file);
      setTracks(previous => [...previous, saved]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The background track could not be saved.');
    } finally {
      setUploading(false);
    }
  }

  const togglePlay = (id: string) => {
    if (playingId === id) {
      setPlayingId(null);
    } else {
      setPlayingId(id);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-2xl font-extrabold text-white tracking-tight">Music & Songs</h2>
        <p className="text-xs text-slate-400 mt-1">
          Make a Short from a full song, or add a background track in the clip editor.
        </p>
      </div>
      <div className="music-actions">
        <button type="button" className="workbench-primary" onClick={onStartSong}>Make clips from a song</button>
        <label className="source-label">Add a background track (MP3 or WAV)
          <input type="file" accept=".mp3,.wav" disabled={uploading}
            onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; void addTrack(file); }} />
        </label>
      </div>
      {uploading && <p role="status">Adding track…</p>}
      {error && <p className="batch-error" role="alert">{error}</p>}

      <div className="space-y-3">
        {tracks.map((track) => (
          <div
            key={track.id}
            className="p-4 rounded-2xl bg-dark-900/60 border border-slate-800 flex items-center justify-between hover:border-slate-700 transition"
          >
            <div className="flex items-center gap-4">
              <button
                onClick={() => togglePlay(track.id)}
                aria-label={playingId === track.id ? 'Stop ' + track.name : 'Preview ' + track.name}
                aria-pressed={playingId === track.id}
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition ${
                  playingId === track.id ? 'bg-brand-500 text-white' : 'bg-slate-800 text-slate-300'
                }`}
              >
                <IconPlay className="w-5 h-5 ml-0.5" />
              </button>
              <div>
                <h4 className="font-bold text-sm text-white">{track.name}</h4>
                <p className="text-[11px] text-slate-400 capitalize">Category: {track.category.replace('_', ' ')} • Duration: {track.duration}s</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {playingId === track.id && (
                <audio
                  src={`/api/music/${track.id}/stream`}
                  autoPlay
                  onEnded={() => setPlayingId(null)}
                />
              )}
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-400">
                {track.category === 'user_uploaded' ? 'Your track' : 'Built-in instrumental'}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
