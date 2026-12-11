import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { IconTractor, IconSparkles, IconCheck } from '../components/Icons';

export const TeluguVillagePage: React.FC = () => {
  const [presets, setPresets] = useState<any>(null);
  const [theme, setTheme] = useState('Telugu Village Lifestyle & Farming');
  const [hook, setHook] = useState('పల్లెటూరి అందాలు & రైతన్న కష్టం 🌾');
  const [duration, setDuration] = useState(30);
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    api.getTeluguPresets().then(setPresets).catch(console.error);
  }, []);

  const handleGenerate = async () => {
    setGenerating(true);
    setResult(null);
    try {
      const res = await api.generateTeluguShort({
        theme,
        hook_text: hook,
        clip_duration: duration,
        include_folk_music: true,
        music_style: 'dappu_flute',
        subtitles: true,
        subtitle_style: 'telugu_village'
      });
      setResult(res);
      alert('Telugu Village Short created and queued for render!');
    } catch (e: any) {
      alert(`Error: ${e.message}`);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="p-6 rounded-3xl bg-gradient-to-r from-amber-700/40 via-yellow-900/30 to-emerald-950/40 border border-amber-500/30 space-y-2">
        <h2 className="text-2xl font-extrabold text-amber-300 tracking-tight flex items-center gap-2">
          🌾 Specialized Telugu Village Shorts Studio
        </h2>
        <p className="text-xs text-amber-200/80">
          Tailored specifically for Telugu village life, agriculture, farmers, red tractors, paddy fields, festivals, and folk music.
        </p>
      </div>

      <div className="bg-dark-900/60 border border-slate-800 rounded-3xl p-6 space-y-5">
        <div>
          <label className="block text-xs font-bold text-slate-300 mb-1">Select Theme</label>
          <select
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
          >
            {presets?.themes?.map((t: any) => (
              <option key={t.id} value={t.name}>
                {t.name} – {t.desc}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-300 mb-1">Telugu Opening Hook</label>
          <input
            type="text"
            value={hook}
            onChange={(e) => setHook(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-amber-300 font-semibold"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Duration (Seconds)</label>
            <input
              type="number"
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Folk Instrumental Music</label>
            <div className="px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-emerald-400 font-bold">
              ✓ Traditional Bamboo Flute & Dappu Beats
            </div>
          </div>
        </div>

        <button
          onClick={handleGenerate}
          disabled={generating}
          className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950 font-extrabold text-xs shadow-lg shadow-amber-500/20 transition flex items-center justify-center gap-2"
        >
          <IconSparkles className="w-4 h-4" />
          {generating ? 'Creating Telugu Short...' : 'Create Telugu Village Short Now'}
        </button>
      </div>

      {result && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs space-y-1">
          <p className="font-bold">✓ Short Created: {result.title}</p>
          <p>Virality Score: {result.virality_score}/100 • Rendering in background.</p>
        </div>
      )}
    </div>
  );
};
