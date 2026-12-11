import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { UploadHistoryItem } from '../types';
import { IconYoutube, IconVideo } from '../components/Icons';

export const UploadHistoryPage: React.FC = () => {
  const [history, setHistory] = useState<UploadHistoryItem[]>([]);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const data = await api.getYouTubeHistory();
      setHistory(data);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-2xl font-extrabold text-white tracking-tight">YouTube Upload History</h2>
        <p className="text-xs text-slate-400 mt-1">
          Complete log of all Shorts staged and published to YouTube.
        </p>
      </div>

      <div className="space-y-3">
        {history.length === 0 ? (
          <div className="p-12 text-center rounded-3xl bg-dark-900/60 border border-dashed border-slate-800 text-slate-500 text-xs">
            No videos published to YouTube yet.
          </div>
        ) : (
          history.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-2xl bg-dark-900/60 border border-slate-800 flex items-center justify-between"
            >
              <div>
                <h4 className="font-bold text-sm text-white">{item.title}</h4>
                <p className="text-xs text-slate-400">
                  Uploaded: {new Date(item.uploaded_at).toLocaleString()} • Privacy: {item.privacy_status}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <a
                  href={item.youtube_url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-rose-600/20 text-rose-400 border border-rose-500/30 text-xs font-bold hover:bg-rose-600/30 transition flex items-center gap-1.5"
                >
                  <IconYoutube className="w-3.5 h-3.5" />
                  View Short
                </a>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
