import { IconVideo } from './Icons';
import { navigation } from './Sidebar';

export function Navbar({ activeTab, onNavigate }: { activeTab: string; onNavigate: (tab: string) => void }) {
  const current = navigation.flatMap(group => group.items).find(item => item.id === activeTab);
  return <header className="studio-topbar">
    <div><a href="/studio">Dashboard</a><span aria-hidden="true">/</span><strong>{current?.label || 'Workspace'}</strong></div>
    {activeTab !== 'clips' && <button type="button" className="workbench-secondary" onClick={() => onNavigate('clips')}>
      <IconVideo /> My clips
    </button>}
  </header>;
}
