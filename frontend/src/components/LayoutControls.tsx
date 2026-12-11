import { useState, type CSSProperties, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { api } from '../api';
import type { ClipLayout, OverlayAlign, OverlayTime, Placement } from '../types';

export const defaultLayout: ClipLayout = {
  caption: {enabled: true, y: 76},
  hook: {enabled: false, y: 16, seconds: 3, tilt: 0, text: ''},
  title: {enabled: false, y: 34, seconds: 3, align: 'center'},
  subtitle: {enabled: false, y: 47, text: ''},
  logo: {enabled: false, y: 12, align: 'right', id: null},
  action: {enabled: false, y: 84, text: 'Subscribe for more', icon: 'play', timing: 'closing'},
};

type Layer = Exclude<keyof ClipLayout, 'lyrics'>;
const layers: {id: Layer; title: string; description: string}[] = [
  {id: 'caption', title: 'Captions', description: 'Word highlights for spoken audio'},
  {id: 'hook', title: 'Hook', description: 'An opening line over the video'},
  {id: 'title', title: 'Title', description: 'The clip’s title on the video'},
  {id: 'subtitle', title: 'Subtitle', description: 'A smaller line of custom text'},
  {id: 'action', title: 'Call to action', description: 'Add a subscribe, follow, or like prompt'},
  {id: 'logo', title: 'Logo or image', description: 'Place an uploaded image on the Short'},
];

function Position({title, value, update}: {title: string; value: number; update: (value: number) => void}) {
  return <div className="layer-position">
    <label>{title} height <output>{value}%</output>
      <input type="range" min={8} max={90} value={value} onChange={e => update(+e.target.value)} />
    </label>
    <div className="layer-choices" aria-label={title + ' position'}>
      <button type="button" disabled={value <= 8} onClick={() => update(Math.max(8, value - 5))}>Higher</button>
      <button type="button" disabled={value >= 90} onClick={() => update(Math.min(90, value + 5))}>Lower</button>
    </div>
  </div>;
}

function Choice<T extends string | number>({label,value,items,change}: {
  label:string; value:T; items:{value:T; name:string}[]; change:(value:T)=>void;
}) {
  return <div className="layer-choice-row"><span>{label}</span><div className="layer-choices" role="group" aria-label={label}>
    {items.map(item => <button type="button" key={item.value} aria-pressed={item.value === value}
      onClick={() => change(item.value)}>{item.name}</button>)}
  </div></div>;
}

const durations: {value:OverlayTime; name:string}[] = [{value:3,name:'3 sec'}, {value:5,name:'5 sec'}, {value:0,name:'Full clip'}];
const alignments: {value:OverlayAlign; name:string}[] = [{value:'left',name:'Left'}, {value:'center',name:'Center'}, {value:'right',name:'Right'}];
const actionIcons = {play: '▶', heart: '♥', arrow: '➜', none: ''};

export function LayoutControls({layout,setLayout,disabled = false}: {
  layout:ClipLayout; setLayout:Dispatch<SetStateAction<ClipLayout>>; disabled?:boolean;
}) {
  const [uploading,setUploading] = useState(false);
  const [logoError,setLogoError] = useState('');
  const setLayer = <K extends Layer>(key:K, change:Partial<ClipLayout[K]>) =>
    setLayout(previous => ({...previous,[key]:{...previous[key],...change}}));
  async function chooseLogo(file:File|undefined) {
    if (!file) return;
    setLogoError('');
    setUploading(true);
    try { setLayer('logo',{id:(await api.uploadLogo(file)).id}); }
    catch(error) { setLogoError(error instanceof Error ? error.message : 'The logo could not be uploaded.'); }
    finally { setUploading(false); }
  }

  const controls: Partial<Record<Layer,ReactNode>> = {
    hook: <>
      <label>Hook text<input maxLength={140} value={layout.hook.text} placeholder="Use the clip’s generated hook"
        onChange={e => setLayer('hook',{text:e.target.value})}/></label>
      <label>Hook tilt <output>{layout.hook.tilt}°</output>
        <input type="range" min={-25} max={25} value={layout.hook.tilt} onChange={e => setLayer('hook',{tilt:+e.target.value})} />
      </label>
      <Choice label="Hook on screen" value={layout.hook.seconds} items={durations} change={seconds => setLayer('hook',{seconds})}/>
    </>,
    title: <>
      <Choice label="Title alignment" value={layout.title.align} items={alignments} change={align => setLayer('title',{align})}/>
      <Choice label="Title on screen" value={layout.title.seconds} items={durations} change={seconds => setLayer('title',{seconds})}/>
    </>,
    subtitle: <label>Subtitle text<input maxLength={120} value={layout.subtitle.text} placeholder="Enter a short line"
      onChange={e => setLayer('subtitle',{text:e.target.value})}/></label>,
    action: <>
      <label>Prompt text<input maxLength={48} value={layout.action.text}
        onChange={event => setLayer('action', {text: event.target.value})} /></label>
      <Choice label="Icon" value={layout.action.icon}
        items={[{value:'play',name:'▶ Play'}, {value:'heart',name:'♥ Like'}, {value:'arrow',name:'➜ Arrow'}, {value:'none',name:'None'}]}
        change={icon => setLayer('action', {icon})} />
      <Choice label="Show prompt" value={layout.action.timing}
        items={[{value:'opening',name:'First 4 sec'}, {value:'closing',name:'Last 4 sec'}, {value:'full',name:'Full clip'}]}
        change={timing => setLayer('action', {timing})} />
    </>,
    logo: <>
      <label>{layout.logo.id ? 'Replace logo' : 'Upload logo'}
        <input type="file" accept="image/png,image/jpeg,image/webp" disabled={uploading}
          onChange={e => {const file = e.target.files?.[0]; e.target.value = ''; void chooseLogo(file);}}/>
      </label>
      {uploading && <p className="setup-hint" role="status">Uploading logo…</p>}
      {logoError && <p className="batch-error" role="alert">{logoError}</p>}
      <Choice label="Logo alignment" value={layout.logo.align} items={alignments} change={align => setLayer('logo',{align})}/>
    </>,
  };
  return <fieldset className="layout-controls" disabled={disabled}>
    <legend>Set the layout</legend>
    {layers.map(({id,title,description}) => (
      <div className="layout-layer" key={id}>
        <label className="layer-toggle"><span><strong>{title}</strong><small>{description}</small></span>
          <input type="checkbox" aria-label={'Show ' + title.toLowerCase()} checked={layout[id].enabled}
            onChange={e => setLayer(id,{enabled:e.target.checked})}/>
        </label>
        {layout[id].enabled && <div className="layer-fields">
          <Position title={title} value={layout[id].y} update={y => setLayer(id,{y})}/>
          {controls[id]}
        </div>}
      </div>
    ))}
  </fieldset>;
}

function centered(layer:Placement) {
  return {top: layer.y + '%'};
}

function aligned(layer:Placement & {align:OverlayAlign}): CSSProperties {
  return {...centered(layer), left: layer.align === 'left' ? '6.5%' : layer.align === 'center' ? '50%' : 'auto',
    right:layer.align === 'right' ? '6.5%' : 'auto', transform: layer.align === 'center' ? 'translate(-50%, -50%)' : 'translateY(-50%)',
    textAlign:layer.align};
}

export function LayoutPreview({layout,captions,time}: {layout:ClipLayout; captions:string; time:number}) {
  const words = captions.startsWith('telugu_') ? ['మనసులో', 'ఒక', 'కొత్త', 'పాట'] : ['Keep', 'the', 'good', 'part.'];
  const active = Math.floor(time * 2) % words.length;
  return <>
    {layout.caption.enabled && <span className={'frame-captions look-' + captions} style={centered(layout.caption)}>
      {words.map((word,i) => <span key={word}>{i === active ? <b>{word}</b> : word}{i < words.length - 1 ? ' ' : ''}</span>)}
    </span>}
    {layout.hook.enabled && (!layout.hook.seconds || time < layout.hook.seconds) &&
      <span className="frame-hook" style={{...centered(layout.hook), transform:'translateY(-50%) rotate(' + layout.hook.tilt + 'deg)'}}>
        {layout.hook.text.trim() || 'Here’s where it gets good'}
      </span>}
    {layout.title.enabled && (!layout.title.seconds || time < layout.title.seconds) &&
      <span className="frame-title" style={aligned(layout.title)}>Behind the mic</span>}
    {layout.subtitle.enabled && layout.subtitle.text.trim() &&
      <span className="frame-subtitle" style={centered(layout.subtitle)}>{layout.subtitle.text}</span>}
    {layout.action.enabled && (layout.action.timing === 'full' || (layout.action.timing === 'opening' ? time < 4 : time >= 4))
      && <span className="frame-action" style={centered(layout.action)}>{actionIcons[layout.action.icon]} {layout.action.text}</span>}
    {layout.logo.enabled && layout.logo.id && <img className="frame-logo" alt="Logo preview"
      style={aligned(layout.logo)} src={'/api/clips/overlay-logo/' + layout.logo.id} />}
  </>;
}
