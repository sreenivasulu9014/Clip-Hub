import { useEffect, useRef, useState } from 'react';
import { api, ClipPostDetails, withHashtags } from '../api';

export function postCopy(details: ClipPostDetails, platform: 'youtube' | 'instagram') {
  if (platform === 'instagram') return withHashtags(
    [details.instagram.caption, details.instagram.link].filter(Boolean).join('\n\n'), details.instagram.hashtags);
  const youtube = details.youtube;
  return [
    'Title\n' + youtube.title,
    'Description\n' + withHashtags([youtube.description, youtube.link].filter(Boolean).join('\n\n'), youtube.hashtags),
    youtube.tags.length ? 'Tags\n' + youtube.tags.join(', ') : '',
  ].filter(Boolean).join('\n\n');
}

type Fields = Record<'title' | 'description' | 'youtubeHashtags' | 'tags' | 'caption' | 'instagramHashtags'
  | 'youtubeLink' | 'instagramLink' | 'youtubeComment' | 'instagramComment', string>;

export function PostDetailsDialog({ clipId, onClose }: { clipId: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [fields, setFields] = useState<Fields>();
  const [platform, setPlatform] = useState<'youtube' | 'instagram'>('youtube');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    dialog.current?.showModal();
    let active = true;
    api.getPostDetails(clipId).then(({ youtube, instagram }) => {
      if (!active) return;
      setFields({
        title: youtube.title, description: youtube.description, youtubeHashtags: youtube.hashtags.join(' '),
        tags: youtube.tags.join(', '), caption: instagram.caption, instagramHashtags: instagram.hashtags.join(' '),
        youtubeLink: youtube.link || '', instagramLink: instagram.link || '',
        youtubeComment: youtube.comment || '', instagramComment: instagram.comment || '',
      });
    }).catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [clipId]);

  const hashtags = (value: string) => [...new Set(value.split(/[\s,]+/u)
    .map(tag => tag.replace(/[^\p{L}\p{M}\p{N}_]/gu, '')).filter(Boolean).map(tag => '#' + tag))];
  const details = (): ClipPostDetails | undefined => fields && ({
    youtube: {
      title: fields.title.trim(), description: fields.description.trim(),
      hashtags: hashtags(fields.youtubeHashtags), tags: [...new Set(fields.tags.split(',').map(tag => tag.trim()).filter(Boolean))],
      link: fields.youtubeLink.trim() || null, comment: fields.youtubeComment.trim(),
    },
    instagram: { caption: fields.caption.trim(), hashtags: hashtags(fields.instagramHashtags),
      link: fields.instagramLink.trim() || null, comment: fields.instagramComment.trim() },
  });
  const update = (key: keyof Fields, value: string) => {
    setFields(prev => prev && { ...prev, [key]: value });
    setMessage('');
    setError('');
  };
  const save = async () => {
    const draft = details();
    if (!draft) return;
    setMessage('');
    setError('');
    if (!draft.youtube.title) { setPlatform('youtube'); setError('Enter a YouTube title.'); return; }
    if (draft.youtube.hashtags.length > 12 || draft.youtube.tags.length > 20 || draft.instagram.hashtags.length > 5) {
      setError('Use up to 12 YouTube hashtags, 20 YouTube tags, and 5 Instagram hashtags.');
      return;
    }
    if ([...draft.youtube.hashtags, ...draft.youtube.tags, ...draft.instagram.hashtags].some(tag => tag.length > 80)) {
      setError('Keep each tag or hashtag within 80 characters.');
      return;
    }
    setSaving(true);
    try {
      await api.savePostDetails(clipId, draft);
      window.dispatchEvent(new CustomEvent('clip-post-details-changed', { detail: clipId }));
      setMessage('Saved for this clip.');
    }
    catch (err) { setError((err as Error).message); }
    finally { setSaving(false); }
  };
  const copy = async (value: string) => {
    setError('');
    try { await navigator.clipboard.writeText(value); setMessage('Copied to clipboard.'); }
    catch { setError('Clipboard access failed. You can select and copy the text directly.'); }
  };
  const linkField = platform === 'youtube' ? 'youtubeLink' : 'instagramLink';
  const commentField = platform === 'youtube' ? 'youtubeComment' : 'instagramComment';

  return <dialog ref={dialog} className="workbench-dialog post-dialog" aria-labelledby="post-details-title"
    onCancel={event => { event.preventDefault(); if (!saving) onClose(); }}>
    <header><h2 id="post-details-title">Post details</h2>
      <button type="button" className="workbench-secondary" disabled={saving} onClick={onClose}>Close</button>
    </header>
    {fields ? <>
      <div className="post-platforms" aria-label="Platform">
        <button type="button" className={platform === 'youtube' ? 'workbench-primary' : 'workbench-secondary'}
          aria-pressed={platform === 'youtube'} onClick={() => { setPlatform('youtube'); setMessage(''); }}>YouTube Shorts</button>
        <button type="button" className={platform === 'instagram' ? 'workbench-primary' : 'workbench-secondary'}
          aria-pressed={platform === 'instagram'} onClick={() => { setPlatform('instagram'); setMessage(''); }}>Instagram Reels</button>
      </div>
      <fieldset className="post-fields" disabled={saving}>
        {platform === 'youtube' ? <>
          <label className="source-label">Title<input value={fields.title} maxLength={100} onChange={event => update('title', event.target.value)} /></label>
          <label className="source-label">Description<textarea value={fields.description} maxLength={4000} rows={4}
            onChange={event => update('description', event.target.value)} /></label>
          <label className="source-label">Hashtags<input value={fields.youtubeHashtags} onChange={event => update('youtubeHashtags', event.target.value)} /></label>
          <label className="source-label">Search tags (comma-separated)<input value={fields.tags} onChange={event => update('tags', event.target.value)} /></label>
        </> : <>
          <label className="source-label">Caption<textarea value={fields.caption} rows={6} maxLength={1800}
            onChange={event => update('caption', event.target.value)} /></label>
          <label className="source-label">Hashtags<input value={fields.instagramHashtags} onChange={event => update('instagramHashtags', event.target.value)} /></label>
        </>}
        <label className="source-label">Link<input type="url" value={fields[linkField]} maxLength={2048}
          placeholder="https://…" onChange={event => update(linkField, event.target.value)} /></label>
        <label className="source-label">Comment draft<textarea value={fields[commentField]} maxLength={1000} rows={2}
          onChange={event => update(commentField, event.target.value)} /></label>
        <button type="button" className="workbench-secondary" disabled={!fields[commentField].trim()}
          onClick={() => copy(fields[commentField].trim())}>Copy comment</button>
      </fieldset>
      <footer>
        <button type="button" className="workbench-secondary" disabled={saving} onClick={() => {
          const draft = details();
          if (draft) void copy(postCopy(draft, platform));
        }}>Copy {platform === 'youtube' ? 'YouTube details' : 'Reel caption'}</button>
        <button type="button" className="workbench-primary" disabled={saving} onClick={save}>{saving ? 'Saving…' : 'Save details'}</button>
      </footer>
    </> : !error && <p role="status">Loading post details…</p>}
    {message && <p className="batch-status" role="status">{message}</p>}
    {error && <p className="batch-error" role="alert">{error}</p>}
  </dialog>;
}
