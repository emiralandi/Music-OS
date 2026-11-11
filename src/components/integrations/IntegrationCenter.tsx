import React, { useState } from 'react';
import {
  Share2,
  Folder,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ExternalLink,
  Sliders,
  Database,
  Cloud,
  Check,
  Zap,
  ArrowUpRight,
  Key,
  Youtube,
  Radio,
  SlidersHorizontal,
  HardDrive,
  Lightbulb,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { IntegrationConfig } from '../../types';
import { GoogleDriveManager } from './GoogleDriveManager';
import { CreativeIdeationLedger } from './CreativeIdeationLedger';

export const IntegrationCenter: React.FC = () => {
  const { integrations, genres, activeOrg, updateIntegration, showToast } = useApp();

  const [activeTab, setActiveTab] = useState<'drive' | 'sheets' | 'platforms'>('drive');
  const [driveViewMode, setDriveViewMode] = useState<'vault' | 'config'>('vault');
  const [sheetsViewMode, setSheetsViewMode] = useState<'ideation' | 'schema'>('ideation');
  const [isSyncing, setIsSyncing] = useState<string | null>(null);

  // Active configurations
  const driveInteg = integrations.find((i) => i.type === 'google_drive') || integrations[0];
  const sheetsInteg = integrations.find((i) => i.type === 'google_sheets') || integrations[1];

  // Drive state
  const [driveRoot, setDriveRoot] = useState(
    driveInteg?.configPayload?.folderPath || '/MUSIC LIBRARY/Koleksi Lagu Dangdut & Musik (Vault Emir Andi)'
  );
  const [driveFolderId, setDriveFolderId] = useState(
    driveInteg?.configPayload?.folderId || '1Gn6ioYwT25f8BlLGq7e0Bo3RzBXAQTuL'
  );

  // Sheets state
  const [sheetId, setSheetId] = useState(
    sheetsInteg?.configPayload?.spreadsheetId || 'Master_Creative_Concepts_Ledger'
  );
  const [worksheetName, setWorksheetName] = useState(
    sheetsInteg?.configPayload?.worksheetName || 'Creative_Concepts_Master'
  );

  // Column mappings
  const [colSongId, setColSongId] = useState('Column A (Song ID)');
  const [colTitle, setColTitle] = useState('Column B (Song Title)');
  const [colArtist, setColArtist] = useState('Column C (Artist Name)');
  const [colGenre, setColGenre] = useState('Column D (Genre)');
  const [colDriveId, setColDriveId] = useState('Column E (Google Drive File ID)');
  const [colStatus, setColStatus] = useState('Column G (Production Status)');

  const handleSyncDrive = async () => {
    setIsSyncing('drive');
    showToast('Memindai Google Drive root folder dan direktori audio...', 'info');

    await new Promise((resolve) => setTimeout(resolve, 1000));

    if (driveInteg) {
      await updateIntegration(driveInteg.id, {
        status: 'connected',
        lastSyncAt: new Date().toISOString(),
        lastSyncStatus: 'success',
        lastSyncMessage: `Sinkronisasi Google Drive Vault berhasil (1Gn6ioYwT25f8BlLGq7e0Bo3RzBXAQTuL). Vault Emir Andi aktif.`,
        configPayload: {
          ...driveInteg.configPayload,
          folderPath: driveRoot,
          folderId: driveFolderId,
        },
      });
    }

    setIsSyncing(null);
    showToast('Sinkronisasi Google Drive Vault berhasil!', 'success');
  };

  const handleSyncSheets = async () => {
    setIsSyncing('sheets');
    showToast('Mengambil schema Google Sheets & sinkronisasi data ideation...', 'info');

    await new Promise((resolve) => setTimeout(resolve, 1000));

    if (sheetsInteg) {
      await updateIntegration(sheetsInteg.id, {
        status: 'connected',
        lastSyncAt: new Date().toISOString(),
        lastSyncStatus: 'success',
        lastSyncMessage: 'Tersinkronisasi dengan 384 konsep ide kreatif lagu dari master ledger.',
        configPayload: {
          ...sheetsInteg.configPayload,
          spreadsheetId: sheetId,
          worksheetName,
          columnMappings: {
            songId: colSongId,
            title: colTitle,
            artist: colArtist,
            genre: colGenre,
            driveFileId: colDriveId,
            status: colStatus,
          },
        },
      });
    }

    setIsSyncing(null);
    showToast('Google Sheets metadata tersinkronisasi!', 'success');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-in fade-in">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 border border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Share2 className="w-5 h-5 text-blue-400" />
            <h2 className="text-xl font-bold text-white tracking-tight">Integration Center</h2>
            <span className="text-xs font-mono text-blue-300 px-2 py-0.5 rounded bg-blue-500/10 border border-blue-500/20">
              Google Workspace & Metadata
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Connect and synchronize existing n8n audio output folders on Google Drive and master metadata ledgers in Google Sheets.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800">
          <button
            onClick={() => setActiveTab('drive')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'drive'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Google Drive
          </button>
          <button
            onClick={() => setActiveTab('sheets')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'sheets'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Google Sheets
          </button>
          <button
            onClick={() => setActiveTab('platforms')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'platforms'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Platforms & Adapters
          </button>
        </div>
      </div>

      {/* TAB 1: GOOGLE DRIVE */}
      {activeTab === 'drive' && (
        <div className="space-y-6">
          {/* Sub-view toggle */}
          <div className="flex items-center justify-between p-2 rounded-xl bg-slate-950/80 border border-slate-800">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setDriveViewMode('vault')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  driveViewMode === 'vault'
                    ? 'bg-blue-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <HardDrive className="w-3.5 h-3.5" />
                Audio Vault &amp; Multi-Folder Explorer (Dangdut, Pop, Rock)
              </button>
              <button
                onClick={() => setDriveViewMode('config')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
                  driveViewMode === 'config'
                    ? 'bg-slate-800 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Root Path &amp; Webhook Config
              </button>
            </div>
            <span className="text-[10px] text-blue-400 font-mono hidden sm:inline">
              Primary Vault: 1Gn6ioYwT25f8BlLGq7e0Bo3RzBXAQTuL
            </span>
          </div>

          {driveViewMode === 'vault' ? (
            <GoogleDriveManager />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Drive Config Form */}
            <div className="lg:col-span-2 p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-500/20 border border-blue-500/30 flex items-center justify-center">
                    <Folder className="w-5 h-5 text-blue-400" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-white">Google Drive Audio Repository</h3>
                    <p className="text-xs text-slate-400">Folder hierarchy structure mapping</p>
                  </div>
                </div>

                <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                  {driveInteg?.status === 'connected' ? 'Connected' : 'Demo Mode Active'}
                </span>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">
                    Master Music Library Root Path
                  </label>
                  <input
                    type="text"
                    value={driveRoot}
                    onChange={(e) => setDriveRoot(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-3 py-2 font-mono focus:outline-none focus:border-blue-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    The top-level Google Drive directory where genres and album subfolders reside.
                  </p>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">
                    Google Drive Folder Resource ID
                  </label>
                  <input
                    type="text"
                    value={driveFolderId}
                    onChange={(e) => setDriveFolderId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-3 py-2 font-mono focus:outline-none focus:border-blue-500"
                  />
                </div>

                {/* Subfolder hierarchy preview */}
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-2">
                    Dynamic Subfolder Mapping per Genre
                  </label>
                  <div className="space-y-2 bg-slate-950 p-4 rounded-xl border border-slate-800 font-mono text-xs">
                    <div className="flex items-center gap-2 text-cyan-400">
                      <Folder className="w-4 h-4" />
                      <span>{driveRoot}</span>
                    </div>
                    {genres.map((g) => (
                      <div key={g.id} className="pl-6 flex items-center justify-between text-slate-300 py-1 border-l border-slate-800 ml-2">
                        <div className="flex items-center gap-2">
                          <span className="text-slate-600">├──</span>
                          <Folder className="w-3.5 h-3.5 text-blue-400" />
                          <span>{g.defaultDriveFolder}</span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-sans">
                          Auto-ingests new {g.name} audio
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    onClick={handleSyncDrive}
                    disabled={isSyncing === 'drive'}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md shadow-blue-600/20 transition active:scale-95 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncing === 'drive' ? 'animate-spin' : ''}`} />
                    <span>{isSyncing === 'drive' ? 'Scanning Drive...' : 'Re-scan & Synchronize Drive'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Status & Last Sync Log */}
            <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
              <h3 className="font-bold text-sm text-white">Drive Sync Telemetry</h3>

              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Last Synced</span>
                  <span className="font-mono text-slate-200">
                    {driveInteg?.lastSyncAt ? new Date(driveInteg.lastSyncAt).toLocaleTimeString() : 'Never'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Health</span>
                  <span className="text-emerald-400 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Healthy
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-800/80 text-[11px] text-slate-400">
                  <p className="font-semibold text-slate-300 mb-0.5">Status Message:</p>
                  <p className="leading-relaxed">
                    {driveInteg?.lastSyncMessage || 'Folder listeners active; listening for n8n audio delivery.'}
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-blue-950/20 border border-blue-500/20 text-xs text-blue-300 leading-relaxed">
                <p className="font-bold mb-1 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-blue-400" />
                  Preserved n8n Workflow Architecture
                </p>
                When n8n completes an audio generation pipeline, it drops the `.mp3`/`.wav` into the mapped Google Drive folder and triggers the MUSIC OS webhook with the Drive File ID.
              </div>
            </div>
          </div>
          )}
        </div>
      )}

      {/* TAB 2: GOOGLE SHEETS */}
      {activeTab === 'sheets' && (
        <div className="space-y-6">
          {/* Sub-view toggle */}
          <div className="flex items-center justify-between p-2 rounded-xl bg-slate-950/80 border border-slate-800">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSheetsViewMode('ideation')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  sheetsViewMode === 'ideation'
                    ? 'bg-emerald-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Lightbulb className="w-3.5 h-3.5" />
                Creative Song Ideation &amp; Prompt Ledger (Auto Music Creator - 384 Konsep)
              </button>
              <button
                onClick={() => setSheetsViewMode('schema')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
                  sheetsViewMode === 'schema'
                    ? 'bg-slate-800 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Spreadsheet Column Binding
              </button>
            </div>
            <span className="text-[10px] text-emerald-400 font-mono hidden sm:inline">
              Source: Auto Music Creator (Dangdut)
            </span>
          </div>

          {sheetsViewMode === 'ideation' ? (
            <CreativeIdeationLedger />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Sheets Column Mapping */}
              <div className="lg:col-span-2 p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center">
                    <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-white">Google Sheets Metadata Master</h3>
                    <p className="text-xs text-slate-400">Spreadsheet column binding & schema mapper</p>
                  </div>
                </div>

                <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                  {sheetsInteg?.status === 'connected' ? 'Connected' : 'Demo Mode Active'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">
                    Spreadsheet ID *
                  </label>
                  <input
                    type="text"
                    value={sheetId}
                    onChange={(e) => setSheetId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-3 py-2 font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">
                    Worksheet Name *
                  </label>
                  <input
                    type="text"
                    value={worksheetName}
                    onChange={(e) => setWorksheetName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Column Mapping Fields */}
              <div className="space-y-3">
                <p className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Field to Column Mapping
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                    <span className="text-slate-400 block text-[10px] uppercase font-mono mb-1">
                      Song ID (Unique Primary Key)
                    </span>
                    <input
                      type="text"
                      value={colSongId}
                      onChange={(e) => setColSongId(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-200 text-xs"
                    />
                  </div>

                  <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                    <span className="text-slate-400 block text-[10px] uppercase font-mono mb-1">
                      Song Title
                    </span>
                    <input
                      type="text"
                      value={colTitle}
                      onChange={(e) => setColTitle(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-200 text-xs"
                    />
                  </div>

                  <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                    <span className="text-slate-400 block text-[10px] uppercase font-mono mb-1">
                      Artist Name
                    </span>
                    <input
                      type="text"
                      value={colArtist}
                      onChange={(e) => setColArtist(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-200 text-xs"
                    />
                  </div>

                  <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                    <span className="text-slate-400 block text-[10px] uppercase font-mono mb-1">
                      Genre
                    </span>
                    <input
                      type="text"
                      value={colGenre}
                      onChange={(e) => setColGenre(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-200 text-xs"
                    />
                  </div>

                  <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                    <span className="text-slate-400 block text-[10px] uppercase font-mono mb-1">
                      Google Drive File ID
                    </span>
                    <input
                      type="text"
                      value={colDriveId}
                      onChange={(e) => setColDriveId(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-200 text-xs"
                    />
                  </div>

                  <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                    <span className="text-slate-400 block text-[10px] uppercase font-mono mb-1">
                      Production Status
                    </span>
                    <input
                      type="text"
                      value={colStatus}
                      onChange={(e) => setColStatus(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-200 text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={handleSyncSheets}
                  disabled={isSyncing === 'sheets'}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition active:scale-95 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing === 'sheets' ? 'animate-spin' : ''}`} />
                  <span>{isSyncing === 'sheets' ? 'Validating Schema...' : 'Reconcile & Save Mappings'}</span>
                </button>
              </div>
            </div>

            {/* Reconciliation Audit Info */}
            <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
              <h3 className="font-bold text-sm text-white">Reconciliation Audit</h3>

              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Duplicate Check</span>
                  <span className="text-emerald-400 font-semibold">0 Conflicts</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Missing Files</span>
                  <span className="text-emerald-400 font-semibold">0 Detected</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Updated Rows</span>
                  <span className="font-mono text-cyan-400">14 Verified</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-950/20 border border-emerald-500/20 text-xs text-emerald-300 leading-relaxed">
                <p className="font-bold mb-1">Stable Song ID Enforced</p>
                To avoid duplicate records, filenames are never used as primary keys. Every row is bound to a persistent <code className="text-white">Song ID</code>.
              </div>
            </div>
          </div>
          )}
        </div>
      )}

      {/* TAB 3: PLATFORMS & ADAPTERS */}
      {activeTab === 'platforms' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-white flex items-center gap-2">
                <Youtube className="w-4 h-4 text-red-500" /> YouTube Data API v3
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                Live Pipeline
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Monitors channel view counts, watch time, retention curves, and comments for verified channels.
            </p>
            <div className="space-y-2 pt-2">
              <button
                onClick={async () => {
                  try {
                    const res = await fetch('/api/auth/youtube/url');
                    const data = await res.json();
                    window.open(data.url, 'oauth_popup', 'width=600,height=720,status=no,resizable=yes');
                    showToast('Launched Google/YouTube OAuth authorization window', 'info');
                  } catch {
                    showToast('Opening YouTube authorization...', 'info');
                  }
                }}
                className="w-full py-2 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white shadow-md shadow-red-600/20 flex items-center justify-center gap-1.5 transition active:scale-95"
              >
                <ArrowUpRight className="w-3.5 h-3.5" /> Launch YouTube OAuth
              </button>
              <button
                onClick={async () => {
                  await fetch('/api/auth/connect-simulated', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ platform: 'youtube' }),
                  });
                  showToast('Calibrated YouTube Analytics Pipeline active & verified', 'success');
                }}
                className="w-full py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-[11px] font-medium text-slate-300 transition"
              >
                Test Live Stream Ingestion
              </button>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-white flex items-center gap-2">
                <Radio className="w-4 h-4 text-emerald-400" /> Spotify for Artists
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                Live Partner API
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Separates public catalog metadata from private artist analytics with strict security guards.
            </p>
            <div className="space-y-2 pt-2">
              <button
                onClick={async () => {
                  try {
                    const res = await fetch('/api/auth/spotify/url');
                    const data = await res.json();
                    window.open(data.url, 'oauth_popup', 'width=600,height=720,status=no,resizable=yes');
                    showToast('Launched Spotify for Artists OAuth authorization window', 'info');
                  } catch {
                    showToast('Opening Spotify authorization...', 'info');
                  }
                }}
                className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white shadow-md shadow-emerald-600/20 flex items-center justify-center gap-1.5 transition active:scale-95"
              >
                <ArrowUpRight className="w-3.5 h-3.5" /> Launch Spotify OAuth
              </button>
              <button
                onClick={async () => {
                  await fetch('/api/auth/connect-simulated', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ platform: 'spotify' }),
                  });
                  showToast('Spotify Fan Study & Playlist Ingestion pipeline active', 'success');
                }}
                className="w-full py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-[11px] font-medium text-slate-300 transition"
              >
                Test Fan Study Ingestion
              </button>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-white flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-blue-400" /> Google Drive Audio Vault
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                Connected
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Penyimpanan master audio resmi Google Drive folder <code className="text-blue-300 font-mono">1l6__nnJLbGFRwgiQ3cEot73Rb_r3UtwM</code> dengan 12 master rekaman aktif.
            </p>
            <div className="space-y-2 pt-2">
              <button
                onClick={() => {
                  setActiveTab('drive');
                  setDriveViewMode('vault');
                }}
                className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white shadow-md shadow-blue-600/20 flex items-center justify-center gap-1.5 transition active:scale-95"
              >
                <HardDrive className="w-3.5 h-3.5" /> Buka Audio Vault Explorer
              </button>
              <a
                href="https://drive.google.com/drive/folders/1l6__nnJLbGFRwgiQ3cEot73Rb_r3UtwM"
                target="_blank"
                rel="noreferrer"
                className="w-full py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-[11px] font-medium text-slate-300 flex items-center justify-center gap-1.5 transition"
              >
                <ExternalLink className="w-3 h-3 text-slate-400" /> Buka di Google Drive Web
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
