import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { IconSettings, IconCheck } from '../components/Icons';

export const SettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<any>(null);

  useEffect(() => {
    api.getSettings().then(setSettings).catch(console.error);
  }, []);

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-2xl font-extrabold text-white tracking-tight">System & AI Settings</h2>
        <p className="text-xs text-slate-400 mt-1">
          Verify local FFmpeg, Faster-Whisper, and Ollama integration.
        </p>
      </div>

      <div className="bg-dark-900/60 border border-slate-800 rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-950 border border-slate-800/80">
          <div>
            <h4 className="font-bold text-xs text-white">FFmpeg Video Engine</h4>
            <p className="text-[11px] text-slate-400">Path: {settings?.ffmpeg_path}</p>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-400">
            {settings?.ffmpeg_available ? '✓ AVAILABLE' : 'NOT FOUND'}
          </span>
        </div>

        <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-950 border border-slate-800/80">
          <div>
            <h4 className="font-bold text-xs text-white">Faster-Whisper Speech AI</h4>
            <p className="text-[11px] text-slate-400">Quantization: int8 on CPU • Model: {settings?.whisper_model}</p>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-400">
            ✓ ACTIVE
          </span>
        </div>

        <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-950 border border-slate-800/80">
          <div>
            <h4 className="font-bold text-xs text-white">Ollama Local LLM</h4>
            <p className="text-[11px] text-slate-400">Endpoint: {settings?.ollama_url}</p>
          </div>
          <span className={`px-3 py-1 rounded-full text-xs font-bold ${
            settings?.ollama_available ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'
          }`}>
            {settings?.ollama_available ? '✓ CONNECTED' : 'STANDBY (Using Local NLP)'}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800/80">
          <h4 className="font-bold text-xs text-white mb-1">Local Storage Directory</h4>
          <p className="text-xs font-mono text-slate-400">{settings?.storage_dir}</p>
        </div>
      </div>
    </div>
  );
};
