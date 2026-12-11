import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { YouTubeStatus } from '../types';
import { IconYoutube } from '../components/Icons';

export const YouTubeConnect: React.FC = () => {
  const [status, setStatus] = useState<YouTubeStatus | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    api.getYouTubeStatus().then(setStatus).catch(() => setError(true));
  }, []);

  return (
    <section className="max-w-3xl space-y-4">
      <h2 className="text-2xl font-extrabold text-white">YouTube publishing</h2>
      <div className="space-y-3 rounded-2xl border border-slate-800 bg-dark-900/60 p-6">
        <IconYoutube className="h-7 w-7 text-rose-400" />
        <p className="font-semibold text-white">
          {error ? 'Could not check channel setup' : status?.is_connected
            ? `Credentials configured for ${status.channel_title || status.channel_id}`
            : status ? 'Channel authorization required' : 'Checking channel setup…'}
        </p>
        <p className="text-sm leading-relaxed text-slate-300">
          Download the MP4 and copy its post details to publish manually. Direct publishing requires
          valid Google OAuth credentials for your channel.
        </p>
        <a className="inline-block text-sm font-semibold text-rose-300 underline"
          href="https://studio.youtube.com/" rel="noopener noreferrer" target="_blank">Open YouTube Studio</a>
      </div>
    </section>
  );
};
