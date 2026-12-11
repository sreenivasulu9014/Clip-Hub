import React, { useState } from 'react';
import { IconImage, IconDownload } from '../components/Icons';

export const ThumbnailGen: React.FC = () => {
  const [hookText, setHookText] = useState('WHY NOBODY TALKS ABOUT THIS');
  const [badgeText, setBadgeText] = useState('MUST WATCH');

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-2xl font-extrabold text-white tracking-tight">Thumbnail Generator</h2>
        <p className="text-xs text-slate-400 mt-1">
          Create high-contrast YouTube Shorts cover frames with eye-catching typography.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Preview */}
        <div className="md:col-span-5 flex flex-col items-center">
          <div className="w-[270px] h-[480px] bg-gradient-to-b from-slate-900 via-rose-950 to-black rounded-3xl border-4 border-slate-800 shadow-2xl relative p-5 flex flex-col justify-between overflow-hidden">
            <div className="space-y-2">
              <span className="px-2.5 py-1 rounded-md bg-red-600 text-white font-extrabold text-[10px] tracking-wider uppercase inline-block">
                {badgeText}
              </span>
              <h3 className="text-xl font-extrabold text-yellow-300 uppercase tracking-tight leading-tight drop-shadow-md">
                {hookText}
              </h3>
            </div>

            <div className="p-3 rounded-2xl bg-black/80 backdrop-blur-md border border-white/10 text-center">
              <span className="text-xs font-bold text-white tracking-wider uppercase">
                WATCH FULL SHORT ➔
              </span>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="md:col-span-7 bg-dark-900/60 border border-slate-800 rounded-3xl p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Badge Text</label>
            <input
              type="text"
              value={badgeText}
              onChange={(e) => setBadgeText(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Headline Hook Text</label>
            <textarea
              rows={3}
              value={hookText}
              onChange={(e) => setHookText(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
            />
          </div>

          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800/80 text-xs text-slate-400 space-y-1">
            <p className="font-semibold text-slate-300">⚡ Thumbnails auto-generate on render</p>
            <p>Every clip rendered by ViralClip AI Studio automatically extracts the highest-clarity frame and overlays your hook text.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
