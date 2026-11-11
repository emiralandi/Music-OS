import React, { useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { AppProvider } from './context/AppContext';
import { Sidebar, NavTab } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { AudioPlayerBar } from './components/layout/AudioPlayerBar';
import { ToastContainer } from './components/common/ToastContainer';
import { RoleSwitcherModal } from './components/common/RoleSwitcherModal';
import { ExecutiveDashboard } from './components/dashboard/ExecutiveDashboard';
import { SongLibrary } from './components/songs/SongLibrary';
import { AlbumBuilderPreview } from './components/albums/AlbumBuilderPreview';
import { ArtworkStudio } from './components/artwork/ArtworkStudio';
import { DistributionCenter } from './components/distribution/DistributionCenter';
import { PlatformAnalyticsHub } from './components/analytics/PlatformAnalyticsHub';
import { RevenueIntelligence } from './components/revenue/RevenueIntelligence';
import { ArtistManager } from './components/artists/ArtistManager';
import { GenreManager } from './components/genres/GenreManager';
import { ChannelManager } from './components/channels/ChannelManager';
import { IntegrationCenter } from './components/integrations/IntegrationCenter';
import { AutomationCenter } from './components/automation/AutomationCenter';
import { UserManager } from './components/users/UserManager';
import { DatabaseSchemaDoc } from './components/common/DatabaseSchemaDoc';
import { ChecklistModal } from './components/common/ChecklistModal';

function MainApp() {
  const [currentTab, setCurrentTab] = useState<NavTab>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('view') === 'playlist' || params.get('tab') === 'analytics') {
        return 'analytics';
      }
    }
    return 'dashboard';
  });
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isRoleSwitcherOpen, setIsRoleSwitcherOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex font-sans selection:bg-cyan-500 selection:text-slate-950 pb-24">
      {/* Sidebar Navigation */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        isOpenMobile={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-72 flex flex-col min-w-0">
        <Header
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenRoleSwitcher={() => setIsRoleSwitcherOpen(true)}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {currentTab === 'dashboard' && <ExecutiveDashboard onNavigateTab={setCurrentTab} />}
          {currentTab === 'songs' && <SongLibrary />}
          {currentTab === 'albums' && <AlbumBuilderPreview />}
          {currentTab === 'artwork' && <ArtworkStudio onNavigateToDistribution={() => setCurrentTab('distribution')} />}
          {currentTab === 'distribution' && <DistributionCenter onNavigateToArtwork={() => setCurrentTab('artwork')} />}
          {currentTab === 'analytics' && <PlatformAnalyticsHub />}
          {currentTab === 'revenue' && <RevenueIntelligence />}
          {currentTab === 'artists' && <ArtistManager />}
          {currentTab === 'genres' && <GenreManager />}
          {currentTab === 'channels' && <ChannelManager />}
          {currentTab === 'integrations' && <IntegrationCenter />}
          {currentTab === 'automation' && <AutomationCenter />}
          {currentTab === 'users' && <UserManager />}
          {currentTab === 'schema' && <DatabaseSchemaDoc />}
          {currentTab === 'checklist' && <ChecklistModal />}
        </main>
      </div>

      {/* Persistent Audio Preview Bar */}
      <AudioPlayerBar />

      {/* Toast Notification Container */}
      <ToastContainer />

      {/* Role-Based Access Control Persona Switcher */}
      <RoleSwitcherModal
        isOpen={isRoleSwitcherOpen}
        onClose={() => setIsRoleSwitcherOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <MainApp />
      </AppProvider>
    </AuthProvider>
  );
}
