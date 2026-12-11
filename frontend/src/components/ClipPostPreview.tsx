import { useEffect, useState } from 'react';
import { api, ClipPostDetails, withHashtags } from '../api';

export function ClipPostPreview({clipId, onEdit}: {clipId: string; onEdit: (clipId: string) => void}) {
  const [details, setDetails] = useState<ClipPostDetails>();
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    let current = true;
    async function load() {
      try {
        const next = await api.getPostDetails(clipId);
        if (current) { setDetails(next); setError(''); }
      } catch (err) { if (current) setError((err as Error).message); }
    }
    const changed = (event: Event) => {
      if ((event as CustomEvent<string>).detail === clipId) void load();
    };
    void load();
    window.addEventListener('clip-post-details-changed', changed);
    return () => { current = false; window.removeEventListener('clip-post-details-changed', changed); };
  }, [clipId, open]);
  return <details className="clip-post-preview" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>YouTube &amp; Instagram copy</summary>
    {error ? <p role="alert">{error}</p> : !details ? <p role="status">Loading posting copy…</p> :
      <div className="clip-post-platforms">
        <section>
          <h3>YouTube Shorts</h3>
          <p><b>{details.youtube.title}</b></p>
          <p>{withHashtags(details.youtube.description, details.youtube.hashtags)}</p>
          {details.youtube.link && <p>{details.youtube.link}</p>}
          {!!details.youtube.tags.length && <p><b>Tags</b> {details.youtube.tags.join(', ')}</p>}
          {details.youtube.comment && <p><b>Comment draft</b> {details.youtube.comment}</p>}
        </section>
        <section>
          <h3>Instagram Reels</h3>
          <p>{withHashtags(details.instagram.caption, details.instagram.hashtags)}</p>
          {details.instagram.link && <p>{details.instagram.link}</p>}
          {details.instagram.comment && <p><b>Comment draft</b> {details.instagram.comment}</p>}
        </section>
        <button type="button" className="workbench-secondary" onClick={() => onEdit(clipId)}>Edit or copy</button>
      </div>}
  </details>;
}
