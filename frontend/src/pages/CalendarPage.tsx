import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { PublishScheduleItem } from '../types';
import { IconCalendar, IconTrash } from '../components/Icons';

export const CalendarPage: React.FC = () => {
  const [schedules, setSchedules] = useState<PublishScheduleItem[]>([]);

  useEffect(() => {
    loadSchedules();
  }, []);

  const loadSchedules = async () => {
    try {
      const data = await api.getSchedules();
      setSchedules(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleCancel = async (id: string) => {
    try {
      await api.cancelSchedule(id);
      await loadSchedules();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-2xl font-extrabold text-white tracking-tight">Publishing calendar</h2>
        <p className="text-xs text-slate-400 mt-1">
          Plan when to publish approved Shorts and export each clip for posting.
        </p>
      </div>

      <div className="space-y-3">
        {schedules.length === 0 ? (
          <div className="p-12 text-center rounded-3xl bg-dark-900/60 border border-dashed border-slate-800 text-slate-500 text-xs">
            No scheduled Shorts in the calendar. Approve and schedule clips from Generated Clips.
          </div>
        ) : (
          schedules.map((s) => (
            <div
              key={s.id}
              className="p-4 rounded-2xl bg-dark-900/60 border border-slate-800 flex items-center justify-between"
            >
              <div>
                <h4 className="font-bold text-sm text-white">{s.clip_title}</h4>
                <p className="text-xs text-slate-400">
                  Scheduled for: {new Date(s.scheduled_time).toLocaleString()} • Target: YouTube Shorts
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400">
                  {s.status.toUpperCase()}
                </span>
                <button
                  onClick={() => handleCancel(s.id)}
                  className="p-1.5 text-slate-500 hover:text-rose-400"
                >
                  <IconTrash className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
