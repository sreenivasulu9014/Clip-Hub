import React, { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';

import { Dashboard } from './pages/Dashboard';
import { UploadVideo } from './pages/UploadVideo';
import { ClipGenerator } from './pages/ClipGenerator';
import { GeneratedClips } from './pages/GeneratedClips';
import { VideoEditor } from './pages/VideoEditor';
import { SubtitleEditor } from './pages/SubtitleEditor';
import { MusicLibrary } from './pages/MusicLibrary';
import { ThumbnailGen } from './pages/ThumbnailGen';
import { YouTubeConnect } from './pages/YouTubeConnect';
import { CalendarPage } from './pages/CalendarPage';
import { UploadHistoryPage } from './pages/UploadHistoryPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { TeluguVillagePage } from './pages/TeluguVillagePage';
import { SettingsPage } from './pages/SettingsPage';
import { ClipItem } from './types';
import { api, withHashtags } from './api';
import { PostDetailsDialog } from './pages/PostDetailsDialog';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedVideoId, setSelectedVideoId] = useState<string | undefined>(undefined);
  const [editingClipId, setEditingClipId] = useState<string | undefined>(undefined);
  const [postClipId, setPostClipId] = useState<string>();
  const [songRequest, setSongRequest] = useState(0);

  const navigate = (tab: string) => {
    setActiveTab(tab);
    window.scrollTo(0, 0);
  };

  const handleVideoSelectedForClipping = (videoId: string) => {
    setSelectedVideoId(videoId);
    navigate('clipper');
  };

  const handleEditClip = (clipId: string) => {
    setEditingClipId(clipId);
    navigate('editor');
  };

  const handlePublishClip = async (clip: ClipItem) => {
    if (!clip.is_approved) {
      alert('Please approve this clip before publishing to YouTube.');
      return;
    }
    try {
      const { youtube } = await api.getPostDetails(clip.id);
      if (!confirm(`Upload "${youtube.title}" to YouTube as a private video?`)) return;
      const res = await api.publishShort({
        clip_id: clip.id,
        title: youtube.title,
        description: withHashtags(youtube.description, youtube.hashtags),
        tags: youtube.tags,
        privacy_status: 'private'
      });
      if (res.status === 'success') {
        alert(`Successfully published to YouTube Shorts!\nURL: ${res.youtube_url}`);
        setActiveTab('history');
      } else {
        alert(res.message || 'YouTube did not confirm the upload.');
      }
    } catch (e: any) {
      alert(`Publish error: ${e.message}`);
    }
  };

  return (
    <div className="studio-shell">
      <Sidebar activeTab={activeTab} setActiveTab={navigate} />
      <div className="studio-content">
        <Navbar activeTab={activeTab} onNavigate={navigate} />
        <main className="studio-main">
          <div hidden={activeTab !== 'dashboard'}>
            <Dashboard active={activeTab === 'dashboard'} onNavigate={navigate} songRequest={songRequest}
              onEditClip={handleEditClip} onPostDetails={setPostClipId} onSelectVideo={handleVideoSelectedForClipping} />
          </div>
          {activeTab === 'upload' && <UploadVideo onVideoSelected={handleVideoSelectedForClipping} />}
          {activeTab === 'clipper' && <ClipGenerator initialVideoId={selectedVideoId} onClipsGenerated={() => navigate('clips')} />}
          {activeTab === 'clips' && <GeneratedClips onEditClip={handleEditClip} onPostDetails={setPostClipId} onPublishClip={handlePublishClip} />}
          {activeTab === 'editor' && <VideoEditor clipId={editingClipId} onPostDetails={setPostClipId} onDone={() => setActiveTab('clips')} />}
          {activeTab === 'subtitles' && <SubtitleEditor />}
          {activeTab === 'music' && <MusicLibrary onStartSong={() => {
            setSongRequest(previous => previous + 1);
            navigate('dashboard');
          }} />}
          {activeTab === 'thumbnails' && <ThumbnailGen />}
          {activeTab === 'telugu' && <TeluguVillagePage />}
          {activeTab === 'youtube' && <YouTubeConnect />}
          {activeTab === 'calendar' && <CalendarPage />}
          {activeTab === 'history' && <UploadHistoryPage />}
          {activeTab === 'analytics' && <AnalyticsPage />}
          {activeTab === 'settings' && <SettingsPage />}
        </main>
      </div>
      {postClipId && <PostDetailsDialog key={postClipId} clipId={postClipId} onClose={() => setPostClipId(undefined)} />}
    </div>
  );
};
