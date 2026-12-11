import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { ClipItem } from '../types';
import { ClipActivity } from '../components/ClipActivity';
import { ClipPostPreview } from '../components/ClipPostPreview';
import { IconVideo, IconCheck, IconDownload, IconTrash, IconScissors, IconYoutube } from '../components/Icons';

interface GeneratedClipsProps {
  onEditClip: (clipId: string) => void;
  onPostDetails: (clipId: string) => void;
  onPublishClip: (clip: ClipItem) => void;
}

export const GeneratedClips: React.FC<GeneratedClipsProps> = ({ onEditClip, onPostDetails, onPublishClip }) => {
  const [clips, setClips] = useState<ClipItem[]>([]);
  const [filterApproved, setFilterApproved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadClips();
    const timer = window.setInterval(() => loadClips(false), 3500);
    return () => window.clearInterval(timer);
  }, [filterApproved]);

  const loadClips = async (showLoading = true) => {
    if (showLoading) setLoading(true);
    try {
      const data = await api.getClips(undefined, filterApproved);
      setClips(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleApprove = async (id: string) => {
    try {
      const updated = await api.toggleApprove(id);
      setClips(clips.map((c) => (c.id === id ? updated : c)));
    } catch (e) {
      console.error(e);
    }
  };

  const handleRender = async (id: string) => {
    try {
      const updated = await api.renderClip(id);
      setClips(clips.map((c) => (c.id === id ? updated : c)));
    } catch (e) {
      alert(e instanceof Error ? e.message : 'The Short could not be queued.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this clip?')) return;
    try {
      await api.deleteClip(id);
      setClips(clips.filter((c) => c.id !== id));
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight">Generated Shorts Library</h2>
          <p className="text-xs text-slate-400 mt-1">
            Review candidate clips, preview hooks, approve for YouTube Shorts, or render high-res MP4.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setFilterApproved(!filterApproved)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition ${
              filterApproved
                ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                : 'bg-slate-900 border-slate-800 text-slate-400'
            }`}
          >
            {filterApproved ? '✓ Showing Approved Only' : 'Show Approved Only'}
          </button>
        </div>
      </div>

      {clips.length === 0 ? (
        <div className="bg-dark-900/40 border border-dashed border-slate-800 rounded-3xl p-16 text-center space-y-3">
          <IconVideo className="w-10 h-10 text-slate-600 mx-auto" />
          <p className="text-sm text-slate-400">No clips found matching criteria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {clips.map((clip) => (
            <div
              key={clip.id}
              className="bg-dark-900/60 border border-slate-800 rounded-3xl overflow-hidden flex flex-col justify-between hover:border-slate-700 transition"
            >
              {/* Card Header & Video Teaser */}
              <div className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-brand-500/20 text-brand-400 border border-brand-500/30">
                    {clip.score_breakdown.editor_pick ? 'Editor’s pick' :
                      ('visible_footage' in clip.score_breakdown || 'music_energy' in clip.score_breakdown ? 'Highlight score ' : 'Legacy score ')
                      + clip.virality_score + '/100'}
                  </span>
                  <span className="text-xs font-mono text-slate-400">
                    {Math.round(clip.duration)}s • {clip.status.toUpperCase()}
                  </span>
                </div>

                <h3 className="font-bold text-sm text-white leading-snug">
                  {clip.title}
                </h3>
                {clip.error_message && <p role="status" className="text-xs text-rose-300">{clip.error_message}</p>}

                {clip.hook && (
                  <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block mb-0.5">
                      Opening Hook
                    </span>
                    <p className="text-xs text-slate-300 italic">
                      "{clip.hook}"
                    </p>
                  </div>
                )}

                {/* Hashtags */}
                <div className="flex flex-wrap gap-1">
                  {clip.hashtags.slice(0, 4).map((h, i) => (
                    <span key={i} className="text-[10px] font-mono text-slate-400 bg-slate-800/60 px-1.5 py-0.5 rounded">
                      {h}
                    </span>
                  ))}
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {clip.reason}
                </p>
              </div>

              {/* Actions Footer */}
              <div className="p-4 border-t border-slate-800/80 bg-dark-950/40 space-y-3">
                <div className="flex items-center justify-between">
                  <button
                    onClick={() => handleToggleApprove(clip.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      clip.is_approved
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <IconCheck className="w-3.5 h-3.5" />
                    {clip.is_approved ? 'Approved' : 'Approve'}
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" className="workbench-secondary" onClick={() => onPostDetails(clip.id)}>Post details</button>
                    <button
                      onClick={() => onEditClip(clip.id)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1 transition"
                      title="Edit in Video Editor"
                    >
                      <IconScissors className="w-4 h-4" />
                    </button>
                    {clip.clip_path && (
                      <a
                        href={`/api/clips/${clip.id}/download`}
                        download
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1 transition"
                        title="Download MP4"
                      >
                        <IconDownload className="w-4 h-4" />
                      </a>
                    )}
                    <button
                      onClick={() => handleDelete(clip.id)}
                      className="p-1.5 text-slate-500 hover:text-rose-400 transition"
                      title="Delete Clip"
                    >
                      <IconTrash className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <ClipActivity clip={clip} />
                {clip.status === 'ready' && <ClipPostPreview clipId={clip.id} onEdit={onPostDetails} />}
                {/* Render & Publish Buttons */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={() => handleRender(clip.id)}
                    className="py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition text-center"
                  >
                    {clip.status === 'ready' ? 'Re-Render Short' : 'Render 9:16 MP4'}
                  </button>
                  <button
                    onClick={() => onPublishClip(clip)}
                    className="py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition flex items-center justify-center gap-1.5"
                  >
                    <IconYoutube className="w-3.5 h-3.5" />
                    Publish Short
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
