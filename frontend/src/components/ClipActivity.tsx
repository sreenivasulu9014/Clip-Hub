import { useEffect, useState } from 'react';
import { api } from '../api';
import type { ClipItem } from '../types';

export function ClipActivity({ clip }: { clip: Pick<ClipItem, 'id' | 'status' | 'error_message'> }) {
  const [open, setOpen] = useState(false);
  const [activity, setActivity] = useState<Awaited<ReturnType<typeof api.getClipActivity>>>();
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    let active = true;
    const refresh = async () => {
      try {
        const entries = await api.getClipActivity(clip.id);
        if (active) { setActivity(entries); setError(''); }
      } catch (err) {
        if (active) setError((err as Error).message);
      }
    };
    void refresh();
    const timer = clip.status === 'rendering' ? window.setInterval(refresh, 3000) : undefined;
    return () => { active = false; window.clearInterval(timer); };
  }, [clip.id, clip.status, open]);

  return <details className="clip-activity" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>Render activity</summary>
    {error ? <p role="alert">{error}</p> : !activity ? <p role="status">Loading activity…</p>
      : activity.length ? <ol>{activity.map(entry => <li key={entry.id}>
        <time dateTime={entry.updated_at}>{new Date(entry.updated_at).toLocaleString()}</time>
        <span>{entry.status === 'completed' ? 'Ready' : entry.status === 'failed' ? 'Failed' : 'Rendering'} · {entry.message}</span>
      </li>)}</ol>
      : <p>{clip.status === 'error' ? clip.error_message || 'Render failed.' :
        clip.status === 'ready' ? 'MP4 ready. Earlier render logs are unavailable.' : 'Waiting for the render to start.'}</p>}
  </details>;
}
