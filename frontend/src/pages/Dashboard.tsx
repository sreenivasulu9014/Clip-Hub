import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { api } from '../api';
import { IconDownload, IconPlay, IconScissors, IconSparkles, IconUpload, IconVideo, IconYoutube } from '../components/Icons';
import { defaultLayout, LayoutControls, LayoutPreview } from '../components/LayoutControls';
import { ClipActivity } from '../components/ClipActivity';
import { ClipPostPreview } from '../components/ClipPostPreview';
import { shapes, VideoShape } from '../components/VideoShape';
import type { ClipItem, VideoItem } from '../types';
import './workspace.css';
import previewImage from '../assets/studio-preview.webp';

interface Props {
  active: boolean;
  onNavigate: (tab: string) => void;
  onEditClip: (clipId: string) => void;
  onPostDetails: (clipId: string) => void;
  onSelectVideo: (videoId: string) => void;
  songRequest: number;
}

type Source = 'link' | 'file' | 'library';
type Setup = 'look' | 'layout' | 'shape' | 'length' | 'source';
type Batch = { ids: string[]; source: Pick<VideoItem, 'id' | 'title'> };
type Stage = 'importing' | 'analyzing' | 'generating' | 'rendering';
const statusText: Record<Stage, string> = {
  importing: 'Importing your source…',
  analyzing: 'Analyzing the source and syncing captions…',
  generating: 'Selecting moments for your clips…',
  rendering: 'Rendering your vertical clips…',
};
const youtubeJobKey = 'viralclip.active-youtube-batch';
const localBatchKey = 'viralclip.latest-local-batch';
const youtubeStages = {queued: 'importing', downloading: 'importing', transcribing: 'analyzing',
  selecting: 'generating', rendering: 'rendering'} as const;
const setupSteps = [{id: 'look', label: 'Look'}, {id: 'layout', label: 'Layout'}, {id: 'shape', label: 'Shape'},
  {id: 'length', label: 'Length'}, {id: 'source', label: 'Source'}] as const;
const looks = [
  {id: 'studio', title: 'Spotlight', detail: 'Bright lime highlights'},
  {id: 'hormozi', title: 'Punch', detail: 'Bold word highlights'},
  {id: 'clean', title: 'Editorial', detail: 'Clean, understated captions'},
  {id: 'neon', title: 'Electric', detail: 'Bright accent captions'},
  {id: 'ember', title: 'Ember', detail: 'Warm accents for interviews'},
  {id: 'telugu_lyric', title: 'Telugu Lyric Glow', detail: 'Warm, legible Telugu lyrics'},
  {id: 'telugu_village', title: 'Telugu Folk Gold', detail: 'Gold with a forest-green outline'},
] as const;

function initialYouTubeJob() {
  const requested = new URLSearchParams(window.location.search).get('batch');
  return requested && /^[a-f\d-]{36}$/i.test(requested) ? requested : localStorage.getItem(youtubeJobKey);
}

function initialLocalBatch(): Batch | null {
  if (initialYouTubeJob()) return null;
  try {
    const saved = JSON.parse(localStorage.getItem(localBatchKey) || 'null');
    return saved && Array.isArray(saved.ids) && saved.ids.every((id: unknown) => typeof id === 'string')
      && typeof saved.source?.id === 'string' && typeof saved.source.title === 'string' ? saved : null;
  } catch {
    return null;
  }
}

const sources = [
  { id: 'link', label: 'YouTube link', icon: IconYoutube },
  { id: 'file', label: 'Upload file', icon: IconUpload },
  { id: 'library', label: 'My sources', icon: IconVideo },
] as const;
const audioFilePattern = /\.(mp3|wav|m4a|aac|flac|ogg)$/i;
const sourceWindows = [{ value: 180, label: '3-minute section' }, { value: 300, label: '5-minute section' },
  { value: 600, label: '10-minute section' }, { value: 0, label: 'Full source' }];

const waveform = Array.from({ length: 73 }, (_, index) => {
  const envelope = Math.pow(Math.sin(index * .149), 2);
  return 8 + Math.round(envelope * (16 + (index * 13) % 26));
});

function timecode(value: number) {
  return [Math.floor(value / 60), Math.floor(value % 60)].map(n => String(n).padStart(2, '0')).join(':');
}

function parseStart(text: string) {
  const parts = text.trim().split(':');
  if (parts.length > 3 || parts.some((part, i) => !/^\d+$/.test(part) || (i > 0 && Number(part) >= 60))) return NaN;
  return parts.reduce((total, part) => total * 60 + Number(part), 0);
}

export function Dashboard({ active, onNavigate, onEditClip, onPostDetails, onSelectVideo, songRequest }: Props) {
  const [mode, setMode] = useState<Source>('link');
  const [url, setUrl] = useState('');
  const [linkJob, setLinkJob] = useState(initialYouTubeJob);
  const [setup, setSetup] = useState<Setup>(() => linkJob ? 'source' : 'look');
  const [furthestStep, setFurthestStep] = useState(() => linkJob ? setupSteps.length - 1 : 0);
  const [windowSize, setWindowSize] = useState(180);
  const [startAt, setStartAt] = useState('0:00');
  const [fileWindowSize, setFileWindowSize] = useState(0);
  const [fileStartAt, setFileStartAt] = useState('0:00');
  const [file, setFile] = useState<File | null>(null);
  const [rights, setRights] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [videoId, setVideoId] = useState('');
  const [length, setLength] = useState(() => linkJob ? 30 : 0);
  const [count, setCount] = useState(3);
  const [captions, setCaptions] = useState(() => linkJob ? 'studio' : '');
  const [highlightMode, setHighlightMode] = useState<'video' | 'song' | 'gaming'>('video');
  const songMode = highlightMode === 'song';
  const [language, setLanguage] = useState<'' | 'te'>('');
  const [cropMode, setCropMode] = useState(() => linkJob ? 'smart_crop' : '');
  const [layout, setLayout] = useState(defaultLayout);
  const [previewTime, setPreviewTime] = useState(0);
  const [clips, setClips] = useState<ClipItem[]>([]);
  const [stage, setStage] = useState<Stage | null>(null);
  const [linkMessage, setLinkMessage] = useState('');
  const [pending, setPending] = useState<Batch['source'] | null>(null);
  const [batch, setBatch] = useState<Batch | null>(initialLocalBatch);
  const [selectedClip, setSelectedClip] = useState<ClipItem | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reachable, setReachable] = useState<boolean | null>(null);
  const busy = stage !== null || linkJob !== null;
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!songRequest) return;
    setHighlightMode('song');
    setMode('file');
    setCaptions(previous => previous || 'studio');
    setCropMode(previous => previous || 'smart_crop');
    setLength(previous => previous || 30);
    setFurthestStep(setupSteps.length - 1);
    setSetup('source');
  }, [songRequest]);

  function chooseSource(file: File | null) {
    setFile(file);
    if (file && audioFilePattern.test(file.name)) setHighlightMode('song');
  }

  useEffect(() => {
    if (busy || batch || reachable !== true) return;
    let active = true;
    api.getYouTubeBatch('latest').then(job => {
      if (active && job?.source && job.clip_ids.length) {
        setBatch({ ids: job.clip_ids, source: job.source });
      }
    }).catch(() => {});
    return () => { active = false; };
  }, [busy, batch, reachable]);

  useEffect(() => {
    if (!active && !busy) return;
    let mounted = true;
    const refresh = async () => {
      try {
        const [media, results] = await Promise.all([api.getVideos(), api.getClips()]);
        if (!mounted) return;
        setReachable(true);
        setVideos(media);
        setClips(results);
      } catch {
        if (mounted) setReachable(false);
      }
    };
    void refresh();
    const timer = window.setInterval(refresh, busy ? 2500 : 6000);
    return () => { mounted = false; window.clearInterval(timer); };
  }, [active, busy]);

  useEffect(() => {
    if (selectedClip) dialog.current?.showModal();
    else dialog.current?.close();
  }, [selectedClip]);

  useEffect(() => {
    if (!linkJob) return;
    let mounted = true;
    let timer: number;
    async function check() {
      try {
        const job = await api.getYouTubeBatch(linkJob);
        if (!mounted) return;
        if (job?.source) {
          setVideoId(job.source.id);
          setPending(job.source);
          setBatch({ ids: job.clip_ids, source: job.source });
        }
        if (job && job.status in youtubeStages) {
          setStage(youtubeStages[job.status as keyof typeof youtubeStages]);
          setLinkMessage(job.message);
        } else {
          if (job?.status === 'completed') {
            setNotice(job.message);
            // The next regular poll fills in clip previews if the batch ended
            // between two clip-list requests.
          } else {
            setError(job?.message || 'This YouTube batch is no longer available.');
          }
          if (localStorage.getItem(youtubeJobKey) === linkJob) localStorage.removeItem(youtubeJobKey);
          setLinkJob(null);
          setLinkMessage('');
          setStage(null);
          return;
        }
      } catch {
        if (!mounted) return;
        setLinkMessage('Waiting to reconnect to the local studio. Your batch is saved.');
      }
      timer = window.setTimeout(check, 2600);
    }
    void check();
    return () => { mounted = false; window.clearTimeout(timer); };
  }, [linkJob]);

  const batchClips = batch
    ? batch.ids.map(id => clips.find(clip => clip.id === id)).filter((clip): clip is ClipItem => !!clip)
    : [];
  const rendered = batchClips.filter(clip => clip.status === 'ready').length;

  useEffect(() => {
    if (linkJob || stage !== 'rendering' || !batch || batchClips.length !== batch.ids.length) return;
    if (batchClips.some(clip => clip.status === 'rendering' || clip.status === 'candidate')) return;
    const failures = batchClips.length - rendered;
    if (failures) {
      setError(failures === batchClips.length
        ? batchClips.find(clip => clip.error_message)?.error_message || 'The batch could not be rendered.'
        : String(failures) + ' clips could not be rendered. Open the clip library to retry.');
    }
    if (rendered) setNotice(String(rendered) + (rendered === 1 ? ' clip is ready.' : ' clips are ready.'));
    setStage(null);
  }, [stage, linkJob, batch, batchClips, rendered]);

  const ready = Boolean(captions && cropMode && length && (
    (mode === 'link' && url.trim() && rights) ||
    (mode === 'file' && file) ||
    (mode === 'library' && videos.some(video => video.id === videoId))
  ));

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || setup !== 'source' || !ready) return;
    const existing = videos.find(video => video.id === videoId);
    if ((mode === 'link' && (!url.trim() || !rights)) || (mode === 'file' && !file) ||
        (mode === 'library' && !existing)) return;
    setError('');
    setNotice('');
    setPending(null);
    setBatch(null);
    setStage(mode === 'library' ? 'analyzing' : 'importing');
    try {
      if (mode === 'link') {
        const startSeconds = windowSize ? parseStart(startAt) : 0;
        if (!Number.isFinite(startSeconds) || startSeconds > 86400) {
          throw new Error('Enter a start time in minutes:seconds or hours:minutes:seconds, such as 1:20:00.');
        }
        const job = await api.startYouTubeBatch({url: url.trim(), authorized: rights, duration: length, count, captions,
          start_seconds: startSeconds, window_seconds: windowSize || null, layout, crop_mode: cropMode,
          song_mode: songMode, gaming_mode: highlightMode === 'gaming', language: language || undefined});
        localStorage.setItem(youtubeJobKey, job.id);
        localStorage.removeItem(localBatchKey);
        const route = new URL(window.location.href);
        route.searchParams.set('batch', job.id);
        window.history.replaceState(null, '', route);
        setLinkJob(job.id);
        setLinkMessage(job.message);
        return;
      }
      let source: VideoItem;
      if (mode === 'file' && file) {
        const form = new FormData();
        form.append('file', file);
        if (language) form.append('language', language);
        form.append('song_mode', String(songMode));
        if (fileWindowSize && !audioFilePattern.test(file.name)) {
          const startSeconds = parseStart(fileStartAt);
          if (!Number.isFinite(startSeconds) || startSeconds > 86400) {
            throw new Error('Enter a start time such as 12:30 or 1:20:00.');
          }
          form.append('start_seconds', String(startSeconds));
          form.append('window_seconds', String(fileWindowSize));
        }
        source = await api.uploadVideo(form);
      } else if (existing) {
        source = existing;
      } else {
        throw new Error('Choose a source video.');
      }
      if (!source.id || !source.title) throw new Error('The studio did not return an imported video.');
      setPending(source);
      setVideoId(source.id);
      setVideos(previous => previous.some(item => item.id === source.id) ? previous : [source, ...previous]);
      setStage('analyzing');
      const deadline = Date.now() + 60 * 60 * 1000;
      while (source.status === 'transcribing' || source.status === 'analyzing') {
        await new Promise<void>(resolve => window.setTimeout(resolve, 2200));
        if (Date.now() > deadline) throw new Error('The source is still processing. You can reopen it from My sources.');
        const latest = (await api.getVideos()).find(video => video.id === source.id);
        if (!latest) throw new Error('The source is no longer in the library.');
        source = latest;
      }
      if (source.status === 'error') {
        throw new Error(source.error_message || 'Analysis failed. Open the source library for details.');
      }
      setStage('generating');
      const candidates = await api.generateClips({
        video_id: source.id, preset_durations: [length], target_count: count, virality_threshold: 0,
        subtitle_style: captions, crop_mode: cropMode, background_music: '', layout,
        song_mode: songMode, gaming_mode: highlightMode === 'gaming', telugu_mode: language === 'te',
      });
      if (!candidates.length) throw new Error('The studio did not find a usable clip in the source.');
      const nextBatch = { ids: candidates.map(clip => clip.id), source: { id: source.id, title: source.title } };
      setBatch(nextBatch);
      localStorage.setItem(localBatchKey, JSON.stringify(nextBatch));
      setClips(previous => {
        const ids = new Set(candidates.map(clip => clip.id));
        return [...candidates, ...previous.filter(clip => !ids.has(clip.id))];
      });
      setStage('rendering');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The studio could not finish this request.');
      setStage(null);
    }
  }

  const visibleClips = batch
    ? [...batchClips].sort((a, b) => (a.score_breakdown.editor_pick || Infinity) - (b.score_breakdown.editor_pick || Infinity)
      || b.virality_score - a.virality_score)
    : [...clips].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 6);
  const topClip = batch ? visibleClips.find(clip => clip.status === 'ready') : undefined;
  const audioPreview = mode === 'file' && file && audioFilePattern.test(file.name);
  const batchSource = batch && videos.find(item => item.id === batch.source.id);
  const previewCrop = cropMode || 'smart_crop';
  const shape = shapes.find(item => item.id === previewCrop);
  const stepIndex = setupSteps.findIndex(step => step.id === setup);
  const requiredChoice = setup === 'look' && !captions ? 'Choose a caption style to continue.'
    : setup === 'shape' && !cropMode ? 'Choose a video shape to continue.'
    : setup === 'length' && !length ? 'Choose a clip length to continue.'
    : '';

  function advanceSetup() {
    const nextIndex = stepIndex + 1;
    if (requiredChoice || busy || nextIndex >= setupSteps.length) return;
    setFurthestStep(previous => Math.max(previous, nextIndex));
    setSetup(setupSteps[nextIndex].id);
  }

  return (
    <div className="workbench">
      <div className="workbench-hero">
        <div className="workbench-copy">
          <div className="workbench-kicker"><span /> YOUR SHORT-FORM WORKSPACE</div>
          <h1>Make the<br /><em>short cut.</em></h1>
          <p className="workbench-lead">Turn songs, interviews, and footage into captioned vertical clips on your computer.</p>
          <form className="workbench-form" aria-label="Start a clipping batch" onSubmit={submit}>
            <div className="setup-steps" aria-label="Clip setup">
              {setupSteps.map(({id, label}, index) => <button key={id} type="button" disabled={busy || index > furthestStep}
                aria-current={setup === id ? 'step' : undefined} onClick={() => setSetup(id)}>{label}</button>)}
            </div>

            {setup === 'look' && <fieldset className="look-options">
              <legend>Pick a caption style</legend>
              <div className="look-grid">{looks.map(look => <label key={look.id} className={'look-option look-' + look.id}>
                <input type="radio" name="clip-look" value={look.id} checked={captions === look.id}
                  onChange={() => setCaptions(look.id)} />
                <span className={'look-sample look-' + look.id} aria-hidden="true">
                  {look.id.startsWith('telugu_') ? <>కొత్త <b>పాట</b></> : <>The next <b>moment</b></>}
                </span>
                <span><strong>{look.title}</strong><small>{look.detail}</small></span>
              </label>)}</div>
            </fieldset>}
            {setup === 'layout' && <LayoutControls layout={layout} setLayout={setLayout} disabled={busy} />}
            {setup === 'shape' && <VideoShape value={cropMode} onChange={setCropMode} />}

            {setup === 'source' && <>
            <div className="source-tabs" aria-label="Video source">
              {sources.map(({ id, label, icon: Icon }) => (
                <button type="button" key={id} aria-pressed={mode === id} disabled={busy} onClick={() => setMode(id)}>
                  <Icon />{label}
                </button>
              ))}
            </div>

            {mode === 'link' && <div className="source-input">
              <label className="source-label" htmlFor="workbench-youtube">Video URL</label>
              <input id="workbench-youtube" type="url" value={url} disabled={busy}
                placeholder="https://youtu.be/…" onChange={event => { setUrl(event.target.value); setRights(false); }} required />
              <label className="rights"><input type="checkbox" checked={rights} disabled={busy} required
                onChange={event => setRights(event.target.checked)} /> I have permission to download and edit this video.</label>
              <div className="source-window">
                <label className="source-label">Analyze<select value={windowSize} disabled={busy}
                  onChange={event => setWindowSize(+event.target.value)}>
                  {sourceWindows.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select></label>
                {windowSize > 0 && <label className="source-label">Start at<input value={startAt} disabled={busy} required
                  placeholder="0:00" onChange={event => setStartAt(event.target.value)} /></label>}
              </div>
              <small className="setup-hint">Example: choose 3 minutes and enter 12:30 to analyze 12:30–15:30.</small>
            </div>}
            {mode === 'file' && <><label className={'source-drop' + (dragging ? ' is-dragging' : '')}
              onDragOver={event => { event.preventDefault(); if (!busy) setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={event => { event.preventDefault(); setDragging(false); if (!busy && event.dataTransfer.files[0]) chooseSource(event.dataTransfer.files[0]); }}>
              <IconUpload /><span><strong>{file?.name || 'Choose a video or song'}</strong><small>MP4, MOV, MKV, WebM, MP3, WAV, M4A, AAC, FLAC, OGG</small></span>
              <input type="file" aria-label="Choose a video or song" disabled={busy} accept=".mp4,.mov,.mkv,.webm,.mp3,.wav,.m4a,.aac,.flac,.ogg"
                onChange={event => chooseSource(event.target.files?.[0] || null)} />
            </label>
              {file && !audioFilePattern.test(file.name) && <div className="source-window">
                <label className="source-label">Analyze<select value={fileWindowSize} disabled={busy}
                  onChange={event => setFileWindowSize(+event.target.value)}>
                  {[...sourceWindows].reverse().map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select></label>
                {fileWindowSize > 0 && <label className="source-label">Start at<input value={fileStartAt} disabled={busy} required
                  placeholder="12:30" onChange={event => setFileStartAt(event.target.value)} /></label>}
              </div>}
            </>}
            <div className="song-source-options">
              <label className="source-label">Highlight mode
                <select value={highlightMode} disabled={busy} onChange={event => {
                  const value = event.target.value;
                  setHighlightMode(value === 'gaming' || value === 'song' ? value : 'video');
                  if (value === 'gaming') setCropMode('gameplay_fit');
                  else if (cropMode === 'gameplay_fit') setCropMode('smart_crop');
                }}>
                  <option value="video">Video and dialogue</option><option value="song">Music and lyrics</option>
                  <option value="gaming">Gaming and action</option>
                </select>
              </label>
              <label className="source-label">Caption language
                <select disabled={busy || mode === 'library'} value={language} onChange={event => {
                  const value = event.target.value === 'te' ? 'te' : '';
                  setLanguage(value);
                  if (value === 'te') setCaptions('telugu_lyric');
                }}>
                  <option value="">Auto-detect</option><option value="te">తెలుగు · Telugu</option>
                </select>
              </label>
            </div>
            <p className="setup-hint">{mode === 'library' ? 'Saved sources use their original transcription.' :
              songMode ? 'Audio files get a vertical waveform. You can correct sung lyrics in the editor.' : 'Use files you own or have permission to edit.'}</p>
            {mode === 'library' && <label className="source-label">Source video
              <select value={videoId} disabled={busy} onChange={event => setVideoId(event.target.value)}>
                <option value="">{videos.length ? 'Choose an imported video' : 'No imported videos yet'}</option>
                {videos.map(video => <option key={video.id} value={video.id}>{video.title} · {timecode(video.duration)}</option>)}
              </select>
            </label>}
            </>}

            {setup === 'length' && <div className="batch-options setup-length">
              <label>Clip length<select value={length} disabled={busy} onChange={event => setLength(+event.target.value)}>
                <option disabled value={0}>Choose a length</option>
                {[15, 30, 45, 60].map(value => <option key={value} value={value}>{value} sec</option>)}
              </select></label>
              <label>Up to<select value={count} disabled={busy} onChange={event => setCount(+event.target.value)}>
                {[1, 3, 5, 8, 12].map(value => <option key={value} value={value}>{value} {value === 1 ? 'clip' : 'clips'}</option>)}
              </select></label>
              <p className="setup-hint">The studio may find fewer clips in a short source.</p>
            </div>}
            {requiredChoice && <p className="setup-hint">{requiredChoice}</p>}
            <div className="workbench-actions">
              {setup !== 'source' && <button type="button" className="workbench-primary"
                disabled={busy || Boolean(requiredChoice)} onClick={advanceSetup}>Continue</button>}
              {setup === 'source' && <button type="submit" className="workbench-primary" disabled={!ready || busy}>
                <IconScissors />{busy ? 'Batch in progress' : 'Generate clips'}
              </button>}
              {setup !== 'look' && <button type="button" className="workbench-secondary" disabled={busy}
                onClick={() => setSetup(setupSteps[stepIndex - 1].id)}>Back</button>}
              {setup === 'source' && <button type="button" className="workbench-secondary"
                onClick={() => onNavigate('clipper')}>Advanced settings</button>}
            </div>
            {busy && <p className="batch-status" role="status"><span className="status-spinner" />
              {linkMessage || (stage ? statusText[stage] : 'Checking your YouTube batch…')}
              {stage === 'rendering' && batch && batch.ids.length > 0 && ' ' + rendered + '/' + batch.ids.length}</p>}
            {error && <p className="batch-error" role="alert">{error}</p>}
            {notice && <p className="batch-status" role="status">{notice}</p>}
            {error && pending && (!batch || batch.ids.length === 0) && <button className="workbench-secondary" type="button"
              onClick={() => onSelectVideo(pending.id)}>Open source in generator</button>}
          </form>
        </div>

        <figure className="preview-board" aria-label={audioPreview ? 'Example vertical song waveform' : 'Example of portrait framing and word-highlight captions'}>
          <div className="preview-top">
            <span><IconVideo /> {audioPreview ? 'Song waveform' : shape?.title || 'Video'} preview</span><span>9:16</span>
          </div>
          <div className="preview-stage">
            <div className={'preview-frame ' + (audioPreview ? 'song-preview' : 'shape-' + previewCrop)}>
              {audioPreview ? <div className="song-preview-wave" aria-hidden="true">
                {waveform.slice(0, 50).map((height, i) => <span key={i} style={{ height: height * 2 + '%' }} />)}
              </div> : <img className="frame-source" src={previewImage} alt="Example podcast creator speaking into a microphone" />}
              <LayoutPreview layout={layout} captions={captions || 'studio'} time={setup === 'layout' ? previewTime : 0} />
            </div>
          </div>
          {setup === 'layout' && <label className="preview-scrub">
            Preview time <output>{previewTime.toFixed(1)} sec</output>
            <input type="range" min="0" max="8" step=".5" value={previewTime}
              onChange={event => setPreviewTime(+event.target.value)} />
          </label>}
          <div className="preview-timeline" aria-hidden="true">
            <div className="waveform">
              {waveform.map((height, i) => <span key={i} style={{ '--bar': height + '%' } as CSSProperties} />)}
              <div className="timeline-range" />
            </div>
            <div className="timeline-label"><span>00:00</span><span>00:15</span><span>00:30</span></div>
          </div>
          <figcaption className="preview-bottom"><span>Example output</span><span>1080 × 1920 · 30 FPS</span></figcaption>
        </figure>
      </div>

      <section className="workbench-library" aria-labelledby="recent-clips">
        <div className="library-head"><div><h2 id="recent-clips">{batch ? 'This batch' : 'Recent clips'}</h2>
          <p>{batch ? batch.source.title : 'Preview and download the clips you create.'}</p></div>
          <button type="button" className="workbench-secondary" onClick={() => onNavigate('clips')}>Open clip library</button></div>
        {batchSource && audioFilePattern.test(batchSource.original_filename) && <label className="source-label full-song-preview">
          Full track
          <audio aria-label={'Play full track ' + batchSource.title} controls preload="none" src={'/api/videos/' + batchSource.id + '/stream'} />
        </label>}
        {visibleClips.length ? <div className="recent-grid">{visibleClips.map(clip => (
          <article className="recent-card" key={clip.id}>
            <button className="recent-cover" type="button" disabled={clip.status !== 'ready'}
              aria-label={'Preview ' + clip.title} onClick={() => setSelectedClip(clip)}>
              {clip.status === 'ready' && clip.thumbnail_path
                ? <img loading="lazy" alt="" src={'/api/clips/' + clip.id + '/thumbnail'} />
                : <IconVideo />}
              {clip.status === 'ready' && <span className="cover-play"><IconPlay /></span>}
              <span className="cover-time">{timecode(clip.duration)}</span>
            </button>
            <div className="recent-details"><strong title={clip.title}>{clip.title}</strong>
              <small>{clip.status === 'ready' ? clip.score_breakdown.editor_pick ? 'Editor’s pick'
                : clip.id === topClip?.id ? 'Highest highlight score' : 'Ready to review'
                : clip.status === 'error' ? 'Render failed' : 'Rendering'}</small>
              {clip.status === 'ready' && !!clip.score_breakdown.editor_pick && <p className="clip-signal">{clip.reason}</p>}
              {clip.status === 'ready' && ('visible_footage' in clip.score_breakdown || 'music_energy' in clip.score_breakdown) && <p className="clip-signal">
                <b>{clip.virality_score}/100 highlight score</b><span>{clip.reason}</span></p>}
              <div>
                {clip.status === 'ready' && <a aria-label={'Download ' + clip.title} className="workbench-secondary"
                  href={'/api/clips/' + clip.id + '/download'}><IconDownload /> MP4</a>}
                {clip.status === 'ready' && <button type="button" className="workbench-secondary" onClick={() => onEditClip(clip.id)}>Edit</button>}
                <button type="button" className="workbench-secondary" onClick={() => onPostDetails(clip.id)}>Post details</button>
                {clip.status === 'error' && <p className="batch-error">{clip.error_message}</p>}
              </div>
              <ClipActivity clip={clip} />
              {clip.status === 'ready' && <ClipPostPreview clipId={clip.id} onEdit={onPostDetails} />}
            </div>
          </article>
        ))}</div> : <div className="library-empty"><IconSparkles /><div><strong>{reachable === false ? 'The local studio is reconnecting' :
          busy ? 'Batch in progress' : 'No clips to show yet'}</strong>
          <p>{reachable === false ? 'Clips will reappear when the local server is reachable.' :
            busy ? 'Your clips will appear here as they render.' : 'Start a batch above to create clips.'}</p></div></div>}
      </section>

      <dialog ref={dialog} className="workbench-dialog" aria-label="Clip preview"
        onCancel={event => { event.preventDefault(); setSelectedClip(null); }}>
        {selectedClip && <><header><strong>{selectedClip.title}</strong>
          <button type="button" className="workbench-secondary" onClick={() => setSelectedClip(null)}>Close</button></header>
          <video src={'/api/clips/' + selectedClip.id + '/stream'} controls playsInline preload="metadata" />
          <footer><a className="workbench-secondary" href={'/api/clips/' + selectedClip.id + '/download'}><IconDownload /> Download MP4</a>
            <button type="button" className="workbench-secondary" onClick={() => {
              onEditClip(selectedClip.id); setSelectedClip(null);
            }}>Edit clip</button></footer></>}
      </dialog>
    </div>
  );
}
