import { useState } from 'react';
import {
  IconVideo, IconScissors, IconSparkles, IconYoutube, IconCalendar, IconMusic,
  IconSubtitles, IconImage, IconChart, IconTractor, IconSettings, IconUpload,
} from './Icons';

export const navigation = [
  { title: 'Workspace', items: [
    { id: 'dashboard', label: 'Create clips', icon: IconSparkles },
    { id: 'upload', label: 'Sources', icon: IconUpload },
    { id: 'clipper', label: 'Batch settings', icon: IconScissors },
    { id: 'clips', label: 'Clip library', icon: IconVideo },
  ] },
  { title: 'Edit', items: [
    { id: 'editor', label: 'Video editor', icon: IconScissors },
    { id: 'subtitles', label: 'Captions', icon: IconSubtitles },
    { id: 'music', label: 'Music', icon: IconMusic },
    { id: 'thumbnails', label: 'Thumbnails', icon: IconImage },
    { id: 'telugu', label: 'Telugu Village', icon: IconTractor },
  ] },
  { title: 'Publish', items: [
    { id: 'youtube', label: 'YouTube', icon: IconYoutube },
    { id: 'calendar', label: 'Calendar', icon: IconCalendar },
    { id: 'history', label: 'Upload history', icon: IconVideo },
    { id: 'analytics', label: 'Analytics', icon: IconChart },
    { id: 'settings', label: 'Settings', icon: IconSettings },
  ] },
];

export function Sidebar({ activeTab, setActiveTab }: { activeTab: string; setActiveTab: (tab: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  function select(tab: string) {
    setExpanded(false);
    setActiveTab(tab);
  }

  return (
    <aside className="studio-sidebar">
      <div className="studio-sidebar-head">
        <button className="studio-brand" type="button" aria-label="ViralClip home" onClick={() => select('dashboard')}>
          <span className="studio-mark"><IconScissors /></span>
          <span>viral<span className="studio-wordmark-accent">clip</span><small>STUDIO</small></span>
        </button>
        <button type="button" className="studio-mobile-menu" aria-expanded={expanded} aria-controls="studio-nav"
          onClick={() => setExpanded(!expanded)}>{expanded ? 'Close' : 'Menu'}</button>
      </div>
      <nav id="studio-nav" className={expanded ? 'studio-nav expanded' : 'studio-nav'} aria-label="Studio navigation">
        {navigation.map(group => <div className="studio-nav-group" key={group.title}>
          <p>{group.title}</p>
          {group.items.map(({ id, label, icon: Icon }) => <button type="button" key={id}
            aria-current={activeTab === id ? 'page' : undefined} onClick={() => select(id)}>
            <Icon /><span>{label}</span>
          </button>)}
        </div>)}
      </nav>
      <div className="studio-sidebar-footer"><span /> Local workspace</div>
    </aside>
  );
}
