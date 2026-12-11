import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { IconSubtitles, IconCheck } from '../components/Icons';

export const SubtitleEditor: React.FC = () => {
  const [styles, setStyles] = useState<any>({});
  const [selectedStyle, setSelectedStyle] = useState('hormozi');

  useEffect(() => {
    loadStyles();
  }, []);

  const loadStyles = async () => {
    try {
      const data = await api.getSubtitleStyles();
      setStyles(data);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-2xl font-extrabold text-white tracking-tight">Synchronized Animated Subtitles</h2>
        <p className="text-xs text-slate-400 mt-1">
          High-retention word-level highlighting with 4 pre-tuned visual templates.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {Object.entries(styles).map(([key, item]: any) => (
          <div
            key={key}
            onClick={() => setSelectedStyle(key)}
            className={`p-6 rounded-3xl border cursor-pointer transition flex flex-col justify-between ${
              selectedStyle === key
                ? 'bg-brand-500/10 border-brand-500 shadow-lg shadow-brand-500/10'
                : 'bg-dark-900/60 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-white">{item.name}</span>
                {selectedStyle === key && (
                  <span className="w-5 h-5 rounded-full bg-brand-500 text-white flex items-center justify-center text-xs">
                    ✓
                  </span>
                )}
              </div>

              {/* Subtitle Card Preview */}
              <div className="h-28 rounded-2xl bg-slate-950 flex items-center justify-center p-4 text-center border border-slate-800">
                {key === 'hormozi' && (
                  <p className="font-extrabold text-lg uppercase tracking-tight text-white">
                    THIS IS A <span className="text-yellow-400">VIRAL</span> MOMENT
                  </p>
                )}
                {key === 'clean' && (
                  <p className="font-medium text-base text-white">
                    Clean minimalist <span className="text-amber-300 font-bold">synchronized</span> text
                  </p>
                )}
                {key === 'neon' && (
                  <p className="font-extrabold text-lg tracking-wide text-cyan-300 drop-shadow-[0_0_8px_rgba(6,182,212,0.8)]">
                    NEON <span className="text-pink-500 drop-shadow-[0_0_8px_rgba(236,72,153,0.8)]">CYAN & MAGENTA</span>
                  </p>
                )}
                {key === 'telugu_village' && (
                  <p className="font-bold text-lg text-white">
                    పల్లెటూరి <span className="text-amber-400">అందాలు & సంస్కృతి</span>
                  </p>
                )}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
              <span>Font: {item.fontname}</span>
              <span>Alignment: Bottom Center</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
