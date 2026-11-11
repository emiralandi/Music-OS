import React, { useState, useEffect } from 'react';
import {
  Menu,
  Search,
  Database,
  CloudCheck,
  Shield,
  LogIn,
  LogOut,
  ChevronDown,
  Sparkles,
  Zap,
  Save,
  HardDrive,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types';
import { AutoSaveBackupModal } from '../common/AutoSaveBackupModal';
import { uploadBackupSnapshotToGoogleDrive, DEFAULT_VAULT_FOLDER_ID } from '../../utils/googleDriveVaultSync';

interface HeaderProps {
  onOpenMobileSidebar: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenRoleSwitcher: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenMobileSidebar,
  searchQuery,
  onSearchChange,
  onOpenRoleSwitcher,
}) => {
  const { activeOrg, isDemoMode, setIsDemoMode, seedInitialDataToFirestore, showToast } = useApp();
  const { currentUser, userProfile, signInWithGoogle, signOut, accessToken, getAccessToken } = useAuth();
  const [isSeeding, setIsSeeding] = useState(false);
  const [isAutoSaveModalOpen, setIsAutoSaveModalOpen] = useState(false);

  // Periodic background auto-save trigger to local server & Google Drive Backup Vault
  useEffect(() => {
    const autoSaveInterval = setInterval(async () => {
      try {
        const cachedFolders = localStorage.getItem('musicos_drive_folders_v2');
        const cachedChannels = localStorage.getItem('musicos_youtube_channels_v2') || localStorage.getItem('musicos_channels_v2');
        const payload: any = {};
        if (cachedFolders) {
          try {
            const parsed = JSON.parse(cachedFolders);
            if (Array.isArray(parsed) && parsed.length > 0) payload.driveFolders = parsed;
          } catch {}
        }
        if (cachedChannels) {
          try {
            const parsed = JSON.parse(cachedChannels);
            if (Array.isArray(parsed) && parsed.length > 0) payload.youtubeChannels = parsed;
          } catch {}
        }

        // 1. Simpan ke local server disk
        await fetch('/api/backup/autosave', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        // 2. Jika token Google Drive aktif, langsung unggah berkas cadangan ke folder Google Drive Vault
        const token = accessToken || (await getAccessToken());
        if (token) {
          await uploadBackupSnapshotToGoogleDrive(token, DEFAULT_VAULT_FOLDER_ID);
        }
      } catch {}
    }, 5 * 60 * 1000);

    return () => clearInterval(autoSaveInterval);
  }, [accessToken, getAccessToken]);

  const handleSeed = async () => {
    setIsSeeding(true);
    try {
      await seedInitialDataToFirestore();
    } finally {
      setIsSeeding(false);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 h-16 bg-slate-950/80 backdrop-blur-md border-b border-slate-800/80 px-4 lg:px-8 flex items-center justify-between gap-4">
      {/* Left: Mobile hamburger & search */}
      <div className="flex items-center gap-3 flex-1 max-w-xl">
        <button
          onClick={onOpenMobileSidebar}
          className="lg:hidden p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-900"
          aria-label="Open mobile navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="relative w-full max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search songs, artists, genres, or Google Drive IDs..."
            className="w-full bg-slate-900/90 border border-slate-800 text-slate-200 placeholder-slate-500 text-xs rounded-lg pl-9 pr-3 py-2 focus:outline-none focus:border-cyan-500 transition"
          />
        </div>
      </div>

      {/* Right: Status Badges, Seed Button, Role Switcher, Google Auth */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Firestore connection badge */}
        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>Firestore Online</span>
        </div>

        {/* Demo / Live Badge Toggle */}
        <button
          onClick={() => {
            setIsDemoMode(!isDemoMode);
            showToast(
              isDemoMode ? 'Switched view to Live Filter' : 'Switched view to Starter Catalog (Demo Data)',
              'info'
            );
          }}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
            isDemoMode
              ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300'
              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
          }`}
          title="Click to toggle between Demo & Live data views"
        >
          <Sparkles className="w-3 h-3" />
          <span>{isDemoMode ? 'Demo Catalog' : 'Live Data'}</span>
        </button>

        {/* Save As & Auto-Sync Google Drive Button */}
        <button
          onClick={() => setIsAutoSaveModalOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-cyan-600/20 via-blue-600/20 to-indigo-600/20 hover:from-cyan-600/30 hover:to-indigo-600/30 border border-cyan-500/40 text-cyan-200 hover:text-white text-xs font-semibold shadow-sm transition active:scale-95"
          title="Buka Menu Save As & Pengaturan Auto-Save Google Drive"
        >
          <Save className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden sm:inline font-bold">Save As &amp; Backup</span>
          <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-300 font-mono">
            Drive
          </span>
        </button>

        {/* Sync Seed to Firestore */}
        <button
          onClick={handleSeed}
          disabled={isSeeding}
          className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-200 hover:text-white text-xs font-medium transition active:scale-95 disabled:opacity-50"
          title="Sync demo catalog directly to your Cloud Firestore database"
        >
          <Database className={`w-3.5 h-3.5 text-cyan-400 ${isSeeding ? 'animate-spin' : ''}`} />
          <span className="hidden lg:inline">{isSeeding ? 'Syncing...' : 'Seed Firestore'}</span>
        </button>

        {/* Role Switcher Pill */}
        <button
          onClick={onOpenRoleSwitcher}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-xs text-slate-200 transition"
          title="Switch role for RBAC permission testing"
        >
          <Shield className="w-3.5 h-3.5 text-purple-400" />
          <span className="hidden sm:inline font-mono uppercase text-[10px] text-purple-300">
            {userProfile.role.replace('_', ' ')}
          </span>
          <ChevronDown className="w-3 h-3 text-slate-400" />
        </button>

        {/* Google Authentication */}
        {currentUser ? (
          <button
            onClick={signOut}
            className="p-1.5 text-slate-400 hover:text-red-400 rounded-lg hover:bg-slate-900 transition"
            title="Sign Out of Firebase"
            aria-label="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={signInWithGoogle}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-600/20 transition active:scale-95"
            title="Sign in with your Google Account"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Google Login</span>
          </button>
        )}
      </div>
    </header>

    {/* Dedicated Save As & Google Drive Backup Vault Modal */}
    <AutoSaveBackupModal
      isOpen={isAutoSaveModalOpen}
      onClose={() => setIsAutoSaveModalOpen(false)}
    />
  </>
);
};
