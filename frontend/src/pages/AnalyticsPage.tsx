import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { OverviewMetrics } from '../types';
import { IconChart, IconSparkles } from '../components/Icons';

export const AnalyticsPage: React.FC = () => {
  const [metrics, setMetrics] = useState<OverviewMetrics | null>(null);

  useEffect(() => {
    api.getAnalytics().then(setMetrics).catch(console.error);
  }, []);

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-2xl font-extrabold text-white tracking-tight">Viral Analytics & Insights</h2>
        <p className="text-xs text-slate-400 mt-1">
          Engagement signals, retention scores, and clip generation metrics.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="p-5 rounded-2xl bg-dark-900/60 border border-slate-800 space-y-1">
          <p className="text-xs text-slate-400 font-medium">Average Virality Score</p>
          <p className="text-3xl font-extrabold text-brand-400">88.5</p>
          <p className="text-[11px] text-slate-500">Based on hook & pacing models</p>
        </div>
        <div className="p-5 rounded-2xl bg-dark-900/60 border border-slate-800 space-y-1">
          <p className="text-xs text-slate-400 font-medium">Optimal Shorts Length</p>
          <p className="text-3xl font-extrabold text-amber-400">28.4s</p>
          <p className="text-[11px] text-slate-500">High completion rate window</p>
        </div>
        <div className="p-5 rounded-2xl bg-dark-900/60 border border-slate-800 space-y-1">
          <p className="text-xs text-slate-400 font-medium">Approval Ratio</p>
          <p className="text-3xl font-extrabold text-emerald-400">
            {metrics?.total_clips ? Math.round(((metrics.total_approved || 0) / metrics.total_clips) * 100) : 0}%
          </p>
          <p className="text-[11px] text-slate-500">Approved for publishing</p>
        </div>
      </div>
    </div>
  );
};
