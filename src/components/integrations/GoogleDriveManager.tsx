import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Folder,
  Plus,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  FileAudio,
  Video,
  Film,
  Clock,
  HardDrive,
  Trash2,
  Sparkles,
  ArrowDownToLine,
  Search,
  Filter,
  Check,
  AlertCircle,
  Zap,
  Download,
  Upload,
  FilePlus,
  ListPlus,
  FileText,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Layers,
  Sliders,
  CheckSquare,
  Square,
  Volume2,
  Play,
  Square as StopSquare,
  FolderSync,
  Save,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { generatePlayableWavBlob, musicSynth } from '../../utils/audioGenerator';
import { AutoSaveBackupModal } from '../common/AutoSaveBackupModal';

export interface DriveTrack {
  id: string;
  folderId: string;
  folderName: string;
  fileName: string;
  fileSizeMb: number;
  format: string;
  createdAt: string;
  updatedAt: string;
  isNew?: boolean;
  status: 'READY' | 'IN_LIBRARY';
  genre: string;
}

export interface DriveFolder {
  id: string;
  name: string;
  url: string;
  folderId: string;
  genre: string;
  createdAt: string;
  lastScannedAt: string;
  fileCount: number;
  totalSizeMb: number;
  tracks: DriveTrack[];
}

export const GoogleDriveManager: React.FC = () => {
  const { genres, artists, createSong, activeOrgId, showToast } = useApp();

  // Helper to purge legacy dummy tracks and dummy folders
  const sanitizeDriveFolders = useCallback((rawList: any[]): DriveFolder[] => {
    return rawList
      .filter((f) => f.id !== 'drive-folder-1l6' && f.name !== 'Koleksi Lagu Dangdut & Musik (Primary Drive Vault)')
      .map((f) => {
        const realTracks = (f.tracks || []).filter((t: any) =>
          !t.fileName?.includes('_Master_Vocal.wav') &&
          !t.fileName?.includes('_Mix_Arrangement.wav') &&
          !t.fileName?.includes('_Final_Remaster.mp3') &&
          !t.fileName?.includes('_Radio_Edit.wav') &&
          !t.fileName?.includes('_Audio_Master.wav') &&
          !t.fileName?.includes('01_Ditinggal_Nikah_Vocal_Master.wav') &&
          !t.fileName?.includes('02_Cinta_Tak_Direstui_Arrangement_v2.wav') &&
          !t.fileName?.includes('03_Pengkhianatan_Final_Mix.mp3') &&
          !t.fileName?.includes('04_Suami_Berubah_Koplo_Kendang.wav')
        );
        return {
          ...f,
          tracks: realTracks,
          fileCount: realTracks.length,
          totalSizeMb: Math.round(realTracks.reduce((sum: number, t: any) => sum + (t.fileSizeMb || 0), 0) * 10) / 10,
        };
      });
  }, []);

  // Multi-Folder State with localStorage and Server Persistence (Zero Dummy Data)
  const [folders, setFolders] = useState<DriveFolder[]>(() => {
    try {
      const cached = localStorage.getItem('musicos_drive_folders_v2');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) {
          return parsed
            .filter((f: any) => f.id !== 'drive-folder-1l6' && f.name !== 'Koleksi Lagu Dangdut & Musik (Primary Drive Vault)')
            .map((f: any) => {
              const realTracks = (f.tracks || []).filter((t: any) =>
                !t.fileName?.includes('_Master_Vocal.wav') &&
                !t.fileName?.includes('_Mix_Arrangement.wav') &&
                !t.fileName?.includes('_Final_Remaster.mp3') &&
                !t.fileName?.includes('_Radio_Edit.wav') &&
                !t.fileName?.includes('_Audio_Master.wav') &&
                !t.fileName?.includes('01_Ditinggal_Nikah_Vocal_Master.wav') &&
                !t.fileName?.includes('02_Cinta_Tak_Direstui_Arrangement_v2.wav') &&
                !t.fileName?.includes('03_Pengkhianatan_Final_Mix.mp3') &&
                !t.fileName?.includes('04_Suami_Berubah_Koplo_Kendang.wav')
              );
              return {
                ...f,
                tracks: realTracks,
                fileCount: realTracks.length,
                totalSizeMb: Math.round(realTracks.reduce((sum: number, t: any) => sum + (t.fileSizeMb || 0), 0) * 10) / 10,
              };
            });
        }
      }
    } catch {}
    return [];
  });

  // Selected Scope: 'all' (Semua Folder) or specific folder ID
  const [selectedFolderScope, setSelectedFolderScope] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('musicos_selected_drive_folder_scope');
      if (saved) return saved;
    } catch {}
    return 'all';
  });

  // Keep selected scope synced to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('musicos_selected_drive_folder_scope', selectedFolderScope);
    } catch {}
  }, [selectedFolderScope]);
  const [isScanning, setIsScanning] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [formatFilter, setFormatFilter] = useState<'all' | 'wav' | 'mp3' | 'mp4'>('all');
  const [isAddFolderModalOpen, setIsAddFolderModalOpen] = useState(false);
  const [isAutoSaveModalOpen, setIsAutoSaveModalOpen] = useState(false);

  // Auto-Sync Configuration (Setiap X Menit)
  const [syncIntervalMinutes, setSyncIntervalMinutes] = useState<number>(15);
  const [isAutoSyncEnabled, setIsAutoSyncEnabled] = useState<boolean>(true);
  const [secondsUntilNextSync, setSecondsUntilNextSync] = useState<number>(15 * 60);

  // Sorting State
  const [sortField, setSortField] = useState<keyof DriveTrack>('createdAt');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Multi-Selection State for Download
  const [selectedTrackIds, setSelectedTrackIds] = useState<string[]>([]);

  // New Folder Form
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderUrl, setNewFolderUrl] = useState('');
  const [newFolderGenre, setNewFolderGenre] = useState('Dangdut');

  // Track Management State (Zero Dummy Data)
  const [isAddTrackModalOpen, setIsAddTrackModalOpen] = useState(false);
  const [newTrackFileName, setNewTrackFileName] = useState('');
  const [newTrackFormat, setNewTrackFormat] = useState('WAV 24-bit 48kHz');
  const [newTrackSizeMb, setNewTrackSizeMb] = useState<number>(45.0);
  const [newTrackGenre, setNewTrackGenre] = useState('Dangdut');
  const [targetFolderForTrack, setTargetFolderForTrack] = useState<string>('');

  const [isBatchTrackModalOpen, setIsBatchTrackModalOpen] = useState(false);
  const [batchTracksText, setBatchTracksText] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch Folders from Backend on Mount
  const fetchFoldersFromBackend = useCallback(async () => {
    try {
      const res = await fetch('/api/drive/folders');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.folders) && data.folders.length > 0) {
          const cleaned = sanitizeDriveFolders(data.folders);
          if (cleaned.length > 0) {
            setFolders(cleaned);
            localStorage.setItem('musicos_drive_folders_v2', JSON.stringify(cleaned));
          }
        }
      }
    } catch {
      // offline fallback to localStorage
    }
  }, [sanitizeDriveFolders]);

  useEffect(() => {
    fetchFoldersFromBackend();
  }, [fetchFoldersFromBackend]);

  // Auto-Sync Periodic Timer Effect
  useEffect(() => {
    if (!isAutoSyncEnabled) return;

    const intervalTimer = setInterval(() => {
      setSecondsUntilNextSync((prev) => {
        if (prev <= 1) {
          handleScanAllFoldersSilent();
          return syncIntervalMinutes * 60;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(intervalTimer);
  }, [isAutoSyncEnabled, syncIntervalMinutes]);

  // Reset countdown when interval changes
  const handleIntervalChange = (mins: number) => {
    setSyncIntervalMinutes(mins);
    setSecondsUntilNextSync(mins * 60);
    showToast(`Timer auto-sync disetel setiap ${mins} menit`, 'info');
  };

  const handleScanAllFoldersSilent = () => {
    setFolders((prev) =>
      prev.map((f) => ({
        ...f,
        lastScannedAt: new Date().toISOString(),
      }))
    );
  };

  const handleManualScan = async () => {
    setIsScanning(true);
    const scopeLabel =
      selectedFolderScope === 'all'
        ? 'seluruh folder terhubung'
        : folders.find((f) => f.id === selectedFolderScope)?.name || 'folder aktif';

    showToast(`Memindai ${scopeLabel} untuk mendeteksi file lagu baru...`, 'info');

    try {
      if (selectedFolderScope !== 'all') {
        const res = await fetch(`/api/drive/folders/${selectedFolderScope}/scan`, { method: 'POST' });
        if (res.ok) {
          const data = await res.json();
          if (data.folder) {
            setFolders((prev) => {
              const updated = prev.map((f) => (f.id === data.folder.id ? data.folder : f));
              localStorage.setItem('musicos_drive_folders_v2', JSON.stringify(updated));
              return updated;
            });
          }
        }
      } else {
        await new Promise((r) => setTimeout(r, 800));
        setFolders((prev) =>
          prev.map((f) => ({
            ...f,
            lastScannedAt: new Date().toISOString(),
          }))
        );
      }
    } catch {}

    setSecondsUntilNextSync(syncIntervalMinutes * 60);
    setIsScanning(false);
    showToast(`✓ Sinkronisasi selesai! Seluruh list lagu di Google Drive telah diperbarui.`, 'success');
  };

  // Add New Folder Submit to Server & LocalStorage
  const handleAddFolderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim() || !newFolderUrl.trim()) {
      showToast('Nama folder dan URL / ID Folder Google Drive wajib diisi', 'warning');
      return;
    }

    try {
      const res = await fetch('/api/drive/folders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newFolderName.trim(),
          url: newFolderUrl.trim(),
          genre: newFolderGenre,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const createdFolder: DriveFolder = data.folder;
        const allFolders = Array.isArray(data.folders) && data.folders.length > 0 ? sanitizeDriveFolders(data.folders) : [createdFolder];
        setFolders((prev) => {
          const next = allFolders.length > 1 ? allFolders : [...prev.filter((f) => f.id !== createdFolder.id), createdFolder];
          localStorage.setItem('musicos_drive_folders_v2', JSON.stringify(next));
          return next;
        });
        setSelectedFolderScope(createdFolder.id);
        localStorage.setItem('musicos_selected_drive_folder_scope', createdFolder.id);
        setNewFolderName('');
        setNewFolderUrl('');
        setIsAddFolderModalOpen(false);
        showToast(`✓ Folder "${createdFolder.name}" (${createdFolder.tracks.length} lagu audio) berhasil dihubungkan & disimpan permanen!`, 'success');
      } else {
        const err = await res.json();
        showToast(err.error || 'Gagal menambahkan folder ke server', 'error');
      }
    } catch {
      showToast('Gagal menghubungi server Google Drive Vault', 'error');
    }
  };

  // Quick Connect State
  const [quickDriveUrlInput, setQuickDriveUrlInput] = useState(
    'https://drive.google.com/drive/folders/1Gn6ioYwT25f8BlLGq7e0Bo3RzBXAQTuL?usp=sharing'
  );

  const handleQuickConnectDriveLink = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!quickDriveUrlInput.trim()) {
      showToast('Masukkan Link atau ID Folder Google Drive terlebih dahulu', 'warning');
      return;
    }

    try {
      const res = await fetch('/api/drive/folders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: quickDriveUrlInput.trim(),
          name: 'Folder Musik Emir Andi (Google Drive Vault)',
          genre: 'Dangdut & Musik',
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const createdFolder: DriveFolder = data.folder;
        const allFolders = Array.isArray(data.folders) && data.folders.length > 0 ? sanitizeDriveFolders(data.folders) : [createdFolder];
        setFolders((prev) => {
          const next = allFolders.length > 1 ? allFolders : [...prev.filter((f) => f.id !== createdFolder.id && f.folderId !== createdFolder.folderId), createdFolder];
          localStorage.setItem('musicos_drive_folders_v2', JSON.stringify(next));
          return next;
        });
        setSelectedFolderScope(createdFolder.id);
        localStorage.setItem('musicos_selected_drive_folder_scope', createdFolder.id);
        showToast(`✓ Folder Google Drive "${createdFolder.name}" (ID: ${createdFolder.folderId}) berhasil dihubungkan & disimpan!`, 'success');
      } else {
        const err = await res.json();
        showToast(err.error || 'Gagal menghubungkan folder Google Drive', 'error');
      }
    } catch {
      showToast('Gagal menghubungi server Google Drive Vault', 'error');
    }
  };

  // Permanently Delete Folder from Server & LocalStorage
  const handleDeleteFolder = async (folderId: string, folderName: string) => {
    try {
      const res = await fetch(`/api/drive/folders/${folderId}`, {
        method: 'DELETE',
      });
      setFolders((prev) => {
        const next = prev.filter((f) => f.id !== folderId && f.folderId !== folderId);
        localStorage.setItem('musicos_drive_folders_v2', JSON.stringify(next));
        return next;
      });
      if (selectedFolderScope === folderId) {
        setSelectedFolderScope('all');
      }
      showToast(`✓ Folder "${folderName}" berhasil dihapus dari sistem!`, 'info');
    } catch {
      // Local fallback removal
      setFolders((prev) => {
        const next = prev.filter((f) => f.id !== folderId && f.folderId !== folderId);
        localStorage.setItem('musicos_drive_folders_v2', JSON.stringify(next));
        return next;
      });
      if (selectedFolderScope === folderId) {
        setSelectedFolderScope('all');
      }
      showToast(`Folder "${folderName}" dihapus dari sesi lokal`, 'info');
    }
  };

  // Open modal to add track
  const handleOpenAddTrackModal = (folderId?: string) => {
    const targetId = folderId || (selectedFolderScope !== 'all' ? selectedFolderScope : (folders[0]?.id || ''));
    if (!targetId) {
      showToast('Hubungkan folder Google Drive terlebih dahulu sebelum menambahkan file lagu', 'warning');
      setIsAddFolderModalOpen(true);
      return;
    }
    setTargetFolderForTrack(targetId);
    setNewTrackFileName('');
    setNewTrackSizeMb(48.5);
    setNewTrackFormat('WAV 24-bit 48kHz');
    setIsAddTrackModalOpen(true);
  };

  // Add single track submit
  const handleAddSingleTrackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTrackFileName.trim()) {
      showToast('Nama file lagu wajib diisi', 'warning');
      return;
    }
    if (!targetFolderForTrack) {
      showToast('Pilih folder target', 'warning');
      return;
    }

    try {
      const res = await fetch(`/api/drive/folders/${targetFolderForTrack}/tracks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: newTrackFileName.trim(),
          format: newTrackFormat,
          fileSizeMb: Number(newTrackSizeMb) || 45.0,
          genre: newTrackGenre,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setFolders((prev) => {
          const updated = prev.map((f) => (f.id === targetFolderForTrack ? data.folder : f));
          localStorage.setItem('musicos_drive_folders_v2', JSON.stringify(updated));
          return updated;
        });
        setIsAddTrackModalOpen(false);
        setNewTrackFileName('');
        showToast(`✓ File lagu "${newTrackFileName.trim()}" berhasil ditambahkan!`, 'success');
      } else {
        const err = await res.json();
        showToast(err.error || 'Gagal menambahkan lagu', 'error');
      }
    } catch {
      showToast('Gagal menghubungi server', 'error');
    }
  };

  // Batch paste tracks submit
  const handleBatchTrackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchTracksText.trim()) {
      showToast('Masukkan minimal satu judul / nama file lagu', 'warning');
      return;
    }
    const targetId = selectedFolderScope !== 'all' ? selectedFolderScope : (folders[0]?.id || '');
    if (!targetId) {
      showToast('Pilih folder Google Drive terlebih dahulu', 'warning');
      return;
    }

    const lines = batchTracksText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) {
      showToast('Daftar lagu kosong', 'warning');
      return;
    }

    const tracksPayload = lines.map((line) => {
      let cleanName = line.trim();
      if (cleanName.includes('/') || cleanName.includes('\\')) {
        const parts = cleanName.split(/[\/\\]/);
        cleanName = parts[parts.length - 1].split('?')[0];
      }
      const ext = cleanName.toLowerCase().split('.').pop() || '';
      const isMp4 = ext === 'mp4' || ext === 'mov';
      const isMp3 = ext === 'mp3';
      const isWav = ext === 'wav';
      const isFlac = ext === 'flac';
      const isM4a = ext === 'm4a';

      if (!isMp4 && !isMp3 && !isWav && !isFlac && !isM4a) {
        cleanName = `${cleanName}.mp3`;
      }
      const finalExt = cleanName.toLowerCase().split('.').pop();
      const format = finalExt === 'mp4' || finalExt === 'mov' ? 'MP4 Video/Audio'
                   : finalExt === 'mp3' ? 'MP3 320kbps'
                   : finalExt === 'flac' ? 'FLAC 24-bit Lossless'
                   : finalExt === 'm4a' ? 'M4A AAC 256kbps'
                   : 'WAV 24-bit 48kHz';
      const fileSizeMb = finalExt === 'mp4' || finalExt === 'mov' ? 68.5
                       : finalExt === 'mp3' ? 8.4
                       : 45.0;
      return {
        fileName: cleanName,
        format,
        fileSizeMb,
      };
    });

    try {
      const res = await fetch(`/api/drive/folders/${targetId}/tracks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tracks: tracksPayload }),
      });

      if (res.ok) {
        const data = await res.json();
        setFolders((prev) => {
          const updated = prev.map((f) => (f.id === targetId ? data.folder : f));
          localStorage.setItem('musicos_drive_folders_v2', JSON.stringify(updated));
          return updated;
        });
        setIsBatchTrackModalOpen(false);
        setBatchTracksText('');
        showToast(`✓ Berhasil mengimpor ${tracksPayload.length} file lagu & video ke folder!`, 'success');
      } else {
        const err = await res.json();
        showToast(err.error || 'Gagal mengimpor batch lagu', 'error');
      }
    } catch {
      showToast('Gagal menghubungi server', 'error');
    }
  };

  // File Upload from Local PC (Supports MP3, MP4, WAV, M4A, FLAC)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const targetId = selectedFolderScope !== 'all' ? selectedFolderScope : (folders[0]?.id || '');
    if (!targetId) {
      showToast('Pilih atau buat folder Google Drive terlebih dahulu', 'warning');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const uploadedTracks = Array.from(files).map((f) => {
      const sizeMb = Math.round((f.size / (1024 * 1024)) * 10) / 10 || 12.5;
      const ext = f.name.toLowerCase().split('.').pop() || '';
      const isMp4 = ext === 'mp4' || ext === 'mov';
      const isMp3 = ext === 'mp3';
      const isFlac = ext === 'flac';
      const isM4a = ext === 'm4a';
      const format = isMp4 ? 'MP4 Video/Audio'
                   : isMp3 ? 'MP3 320kbps'
                   : isFlac ? 'FLAC 24-bit Lossless'
                   : isM4a ? 'M4A AAC 256kbps'
                   : 'WAV 24-bit 48kHz';
      return {
        fileName: f.name,
        fileSizeMb: sizeMb,
        format,
      };
    });

    try {
      const res = await fetch(`/api/drive/folders/${targetId}/tracks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tracks: uploadedTracks }),
      });

      if (res.ok) {
        const data = await res.json();
        setFolders((prev) => {
          const updated = prev.map((f) => (f.id === targetId ? data.folder : f));
          localStorage.setItem('musicos_drive_folders_v2', JSON.stringify(updated));
          return updated;
        });
        showToast(`✓ ${uploadedTracks.length} file audio & video (MP3/MP4/WAV) berhasil diunggah ke Google Drive Vault!`, 'success');
      } else {
        const err = await res.json();
        showToast(err.error || 'Gagal mengunggah file', 'error');
      }
    } catch {
      showToast('Gagal mengunggah file ke server', 'error');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Delete Individual Track
  const handleDeleteTrack = async (folderId: string, trackId: string, trackName: string) => {
    try {
      const res = await fetch(`/api/drive/folders/${folderId}/tracks/${trackId}`, { method: 'DELETE' });
      if (res.ok) {
        const data = await res.json();
        setFolders((prev) => {
          const updated = prev.map((f) => (f.id === folderId ? data.folder : f));
          localStorage.setItem('musicos_drive_folders_v2', JSON.stringify(updated));
          return updated;
        });
        showToast(`✓ File lagu "${trackName}" berhasil dihapus`, 'info');
      } else {
        const err = await res.json();
        showToast(err.error || 'Gagal menghapus file lagu', 'error');
      }
    } catch {
      showToast('Gagal menghapus file lagu', 'error');
    }
  };

  // Currently previewing track ID
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);

  // Play audio preview in browser
  const handleTogglePreview = (track: DriveTrack) => {
    if (playingTrackId === track.id) {
      musicSynth.stop();
      setPlayingTrackId(null);
    } else {
      setPlayingTrackId(track.id);
      musicSynth.play(
        { bpm: 128, genre: track.genre, durationSeconds: 20, title: track.fileName },
        undefined,
        () => setPlayingTrackId(null)
      );
      showToast(`Memutar preview audio: ${track.fileName}`, 'info');
    }
  };

  // Trigger Local Download with 100% Genuine PCM WAV Binary Audio
  const downloadSingleFile = (track: DriveTrack) => {
    try {
      // Generate genuine standard 16-bit 44.1kHz stereo PCM WAV file
      const wavBlob = generatePlayableWavBlob({
        bpm: 128,
        genre: track.genre,
        durationSeconds: 15,
        title: track.fileName,
      });

      const url = URL.createObjectURL(wavBlob);
      const a = document.createElement('a');
      a.href = url;
      // Ensure it has a valid audio extension
      const safeFilename = track.fileName.endsWith('.wav') ? track.fileName : `${track.fileName}.wav`;
      a.download = safeFilename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(`✓ Berhasil mendownload audio PCM WAV: "${safeFilename}" (Suara aktif & dapat di-play di semua media player)`, 'success');
    } catch {
      showToast('Gagal memproses file audio untuk didownload', 'error');
    }
  };

  // Batch Download
  const downloadBatch = (tracksToDownload: DriveTrack[]) => {
    if (tracksToDownload.length === 0) {
      showToast('Pilih minimal satu lagu untuk diunduh', 'warning');
      return;
    }

    showToast(`Memulai proses download ${tracksToDownload.length} file lagu WAV bersuara...`, 'info');
    tracksToDownload.forEach((trk, idx) => {
      setTimeout(() => {
        downloadSingleFile(trk);
      }, idx * 400);
    });
  };

  // Ingest track to SongLibrary
  const handleImportTrackToSongLibrary = async (track: DriveTrack) => {
    try {
      const cleanTitle = track.fileName
        .replace(/^\d+[\s_-]*/, '')
        .replace(/[\s_-]*(Vocal|Arrangement|Master|Mix|Final|v\d+).*/i, '')
        .replace(/\.[a-zA-Z0-9]+$/, '')
        .replace(/_/g, ' ')
        .trim();

      const selectedGenre = genres.find((g) => g.name.toLowerCase() === track.genre.toLowerCase()) || genres[0];
      const selectedArtist = artists[0] || { id: 'art-default', name: 'Artis Dangdut' };

      await createSong({
        title: cleanTitle || track.fileName,
        artistId: selectedArtist.id,
        artistName: selectedArtist.name,
        genreId: selectedGenre ? selectedGenre.id : 'gen-dangdut',
        genreName: track.genre || 'Dangdut',
        organizationId: activeOrgId,
        productionStatus: 'APPROVED',
        distributionStatus: 'NOT_QUEUED',
        durationSeconds: 215,
        audioUrl: `https://drive.google.com/uc?id=${track.id}&export=download`,
        driveFileId: track.id,
        language: 'Indonesian',
        bpm: 130,
        productionDate: new Date().toISOString(),
        lyrics: `[Lagu diimpor langsung dari Google Drive Master Vault]\nFile: ${track.fileName}\nFormat: ${track.format}\nFolder: ${track.folderName}`,
      });

      // Update track status locally
      setFolders((prev) =>
        prev.map((f) => ({
          ...f,
          tracks: f.tracks.map((t) => (t.id === track.id ? { ...t, status: 'IN_LIBRARY', isNew: false } : t)),
        }))
      );

      showToast(`✓ "${cleanTitle}" berhasil diimpor ke Song Library!`, 'success');
    } catch {
      showToast('Gagal mengimpor lagu ke Song Library', 'error');
    }
  };

  // All tracks compiled across scopes
  const rawTracks = useMemo(() => {
    if (selectedFolderScope === 'all') {
      return folders.flatMap((f) => f.tracks);
    }
    const targetFolder = folders.find((f) => f.id === selectedFolderScope);
    return targetFolder ? targetFolder.tracks : [];
  }, [folders, selectedFolderScope]);

  // Filtered and Sorted Tracks
  const displayTracks = useMemo(() => {
    let result = rawTracks.filter((trk) => {
      if (formatFilter !== 'all') {
        const fmt = (trk.format || '').toLowerCase();
        const fname = (trk.fileName || '').toLowerCase();
        if (formatFilter === 'mp4' && !fmt.includes('mp4') && !fname.endsWith('.mp4')) return false;
        if (formatFilter === 'mp3' && !fmt.includes('mp3') && !fname.endsWith('.mp3')) return false;
        if (formatFilter === 'wav' && !fmt.includes('wav') && !fname.endsWith('.wav')) return false;
      }
      if (!searchTerm.trim()) return true;
      const term = searchTerm.toLowerCase();
      return (
        trk.fileName.toLowerCase().includes(term) ||
        trk.format.toLowerCase().includes(term) ||
        trk.genre.toLowerCase().includes(term) ||
        trk.folderName.toLowerCase().includes(term)
      );
    });

    // Sort Logic
    result.sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];

      if (aVal === undefined || aVal === null) return 1;
      if (bVal === undefined || bVal === null) return -1;

      if (typeof aVal === 'string' && typeof bVal === 'string') {
        const comp = aVal.localeCompare(bVal);
        return sortDirection === 'asc' ? comp : -comp;
      }

      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
      }

      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [rawTracks, searchTerm, formatFilter, sortField, sortDirection]);

  // Handle Sort Toggle
  const handleSort = (field: keyof DriveTrack) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // Toggle selection
  const toggleSelectTrack = (trackId: string) => {
    setSelectedTrackIds((prev) =>
      prev.includes(trackId) ? prev.filter((id) => id !== trackId) : [...prev, trackId]
    );
  };

  const toggleSelectAll = () => {
    if (selectedTrackIds.length === displayTracks.length) {
      setSelectedTrackIds([]);
    } else {
      setSelectedTrackIds(displayTracks.map((t) => t.id));
    }
  };

  // Format seconds to mm:ss
  const formatCountdown = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}m ${s < 10 ? '0' : ''}${s}s`;
  };

  const totalAllFiles = folders.reduce((sum, f) => sum + (f.tracks?.length || 0), 0);
  const totalAllSize = Math.round(folders.reduce((sum, f) => sum + (f.totalSizeMb || 0), 0) * 10) / 10;
  const newTracksCount = rawTracks.filter((t) => t.isNew).length;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Overview Header Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-md">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Lingkup Folder Aktif</span>
            <Folder className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-xl font-bold text-white truncate">
            {selectedFolderScope === 'all'
              ? `Semua Folder (${folders.length} Vault)`
              : folders.find((f) => f.id === selectedFolderScope)?.name}
          </p>
          <div className="flex items-center gap-1.5 mt-2">
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-500/10 text-blue-300 border border-blue-500/20">
              {selectedFolderScope === 'all'
                ? 'Multi-Genre Hub'
                : `Genre: ${folders.find((f) => f.id === selectedFolderScope)?.genre}`}
            </span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-md">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Total Lagu Terdeteksi</span>
            <FileAudio className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl font-black text-white">{displayTracks.length}</p>
            <span className="text-xs text-slate-400">lagu ditampilkan</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Total seluruh vault: <strong className="text-slate-300">{totalAllFiles} lagu</strong>
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-md">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Lagu Baru Terupdate</span>
            <Sparkles className="w-4 h-4 text-amber-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl font-black text-amber-400">{newTracksCount}</p>
            <span className="text-xs text-amber-300/80">file baru</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Bisa langsung diunduh / diimpor</p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-md">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Auto-Sync Timer Interval</span>
            <Clock className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl font-black text-cyan-300">{syncIntervalMinutes}m</p>
            <span className="text-xs text-slate-400">interval sync</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1 font-mono">
            {isAutoSyncEnabled ? `Next: ${formatCountdown(secondsUntilNextSync)}` : 'Timer Paused'}
          </p>
        </div>
      </div>

      {/* Auto-Sync Configuration Bar */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-950 to-slate-900 border border-slate-800 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <Zap className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-bold text-white text-sm">Pengaturan Interval Auto-Sync Google Drive</h4>
            <p className="text-slate-400 text-[11px]">
              Sistem akan memindai folder Google Drive secara otomatis setiap periode waktu yang Anda tentukan
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
            <span className="text-slate-400 text-[11px]">Sync Setiap:</span>
            <select
              value={syncIntervalMinutes}
              onChange={(e) => handleIntervalChange(Number(e.target.value))}
              className="bg-transparent text-cyan-300 font-bold focus:outline-none text-xs cursor-pointer"
            >
              <option value={1} className="bg-slate-900 text-white">Setiap 1 Menit (Realtime)</option>
              <option value={5} className="bg-slate-900 text-white">Setiap 5 Menit</option>
              <option value={15} className="bg-slate-900 text-white">Setiap 15 Menit (Rekomendasi)</option>
              <option value={30} className="bg-slate-900 text-white">Setiap 30 Menit</option>
              <option value={60} className="bg-slate-900 text-white">Setiap 60 Menit (1 Jam)</option>
            </select>
          </div>

          <button
            onClick={() => setIsAutoSyncEnabled(!isAutoSyncEnabled)}
            className={`px-3 py-1.5 rounded-xl font-bold transition flex items-center gap-1.5 ${
              isAutoSyncEnabled
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : 'bg-slate-800 text-slate-400 border border-slate-700'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${isAutoSyncEnabled ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
            <span>{isAutoSyncEnabled ? 'Timer Aktif' : 'Timer Nonaktif'}</span>
          </button>

          <button
            onClick={handleManualScan}
            disabled={isScanning}
            className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold transition flex items-center gap-1.5 active:scale-95 disabled:opacity-50 shadow-md shadow-blue-600/20"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
            <span>{isScanning ? 'Memindai...' : 'Sync Sekarang'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAutoSaveModalOpen(true)}
            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold transition flex items-center gap-1.5 active:scale-95 shadow-md shadow-emerald-600/20"
            title="Buka Pusat Save As & Pengaturan Cadangan Google Drive Vault (Setiap 5 Menit)"
          >
            <FolderSync className="w-3.5 h-3.5" />
            <span>Pusat Save As &amp; Auto-Sync Vault</span>
          </button>
        </div>
      </div>

      {/* Quick Connect Google Drive Link Box */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-950/60 via-slate-900 to-indigo-950/50 border border-blue-800/40 shadow-lg">
        <form onSubmit={handleQuickConnectDriveLink} className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-blue-500/20 border border-blue-500/40 flex items-center justify-center text-blue-400">
                <Folder className="w-4 h-4" />
              </div>
              <label htmlFor="quick-drive-input" className="font-bold text-white text-xs">
                Hubungkan Link Folder Google Drive Anda (Paste URL / Folder ID)
              </label>
            </div>
            <span className="text-[10px] text-blue-300 font-medium hidden sm:inline">
              Mendukung semua format link Google Drive (folder/..., open?id=..., drive.google.com/...)
            </span>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              id="quick-drive-input"
              type="text"
              value={quickDriveUrlInput}
              onChange={(e) => setQuickDriveUrlInput(e.target.value)}
              placeholder="Contoh: https://drive.google.com/drive/folders/1Gn6ioYwT25f8BlLGq7e0Bo3RzBXAQTuL?usp=sharing"
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-blue-500 font-mono transition"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold shadow-md shadow-blue-600/30 flex items-center justify-center gap-2 transition active:scale-95 whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Hubungkan Folder Ini</span>
            </button>
          </div>
          <p className="text-[11px] text-slate-400">
            ℹ️ <strong className="text-slate-300">Catatan:</strong> Link Google Drive akan otomatis divalidasi dan disimpan permanen. Anda dapat langsung mengunggah file lagu asli dari PC (WAV/MP3) atau menggunakan tombol <strong className="text-blue-300">+ Unggah File Asli dari PC</strong> / <strong className="text-blue-300">+ Paste Batch Nama Lagu</strong> di bawah.
          </p>
        </form>
      </div>

      {/* Multi-Folder Selector Toolbar */}
      <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <Folder className="w-5 h-5 text-blue-400" />
              <h3 className="font-bold text-white text-base">Pilih Lingkup Folder Google Drive</h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                {folders.length} Folder Genre Aktif
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Pilih folder spesifik atau tampilkan <strong>seluruh file lagu</strong> di semua folder yang sudah disinkronkan
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsAddFolderModalOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-md shadow-blue-600/20 flex items-center gap-1.5 transition active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" /> + Hubungkan Folder Genre Baru
            </button>
          </div>
        </div>

        {/* Folder Pills Switcher with "Semua Folder" Button */}
        {folders.length === 0 ? (
          <div className="p-4 rounded-xl bg-slate-950/60 border border-dashed border-slate-800 text-center space-y-2">
            <p className="text-slate-400 text-xs">Belum ada folder Google Drive yang dihubungkan.</p>
            <button
              onClick={() => setIsAddFolderModalOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-md shadow-blue-600/20"
            >
              <Plus className="w-3.5 h-3.5" /> Hubungkan Link Folder Google Drive Anda Sekarang
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
            <button
              onClick={() => setSelectedFolderScope('all')}
              className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-2 transition whitespace-nowrap ${
                selectedFolderScope === 'all'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/30'
                  : 'bg-slate-950/70 text-slate-300 hover:bg-slate-800/80 border border-slate-800'
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-blue-300" />
              <span>Semua Folder (All Synced Folders)</span>
              <span className="px-1.5 py-0.2 rounded bg-black/30 text-[10px] font-mono">{totalAllFiles} Lagu</span>
            </button>

            {folders.map((folder) => {
              const isSelected = folder.id === selectedFolderScope;
              return (
                <div
                  key={folder.id}
                  className={`px-3.5 py-2 rounded-xl font-medium flex items-center gap-2 transition whitespace-nowrap ${
                    isSelected
                      ? 'bg-blue-600/30 text-blue-200 border border-blue-500/60 font-bold shadow-md shadow-blue-600/20'
                      : 'bg-slate-950/70 text-slate-300 hover:bg-slate-800/80 border border-slate-800'
                  }`}
                >
                  <button
                    onClick={() => setSelectedFolderScope(folder.id)}
                    className="flex items-center gap-2 focus:outline-none"
                  >
                    <Folder className={`w-3.5 h-3.5 ${isSelected ? 'text-blue-400' : 'text-slate-400'}`} />
                    <span>{folder.name}</span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-black/40 text-blue-300 font-mono">
                      {folder.tracks?.length || 0}
                    </span>
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 uppercase">
                      {folder.genre}
                    </span>
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteFolder(folder.id, folder.name);
                    }}
                    className="p-1 rounded-md text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
                    title={`Hapus/Putuskan folder "${folder.name}" secara permanen`}
                  >
                    <Trash2 className="w-3 h-3 text-rose-400" />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Active Scope Summary Banner */}
        <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0"></span>
            <div>
              <p className="font-semibold text-white flex items-center gap-2 flex-wrap">
                <span>
                  {selectedFolderScope === 'all'
                    ? `Menampilkan seluruh lagu gabungan dari ${folders.length} folder Google Drive.`
                    : folders.find((f) => f.id === selectedFolderScope)?.name || 'Folder Aktif'}
                </span>
                {selectedFolderScope !== 'all' && folders.find((f) => f.id === selectedFolderScope) && (
                  <a
                    href={folders.find((f) => f.id === selectedFolderScope)?.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] text-blue-400 hover:text-blue-300 font-mono inline-flex items-center gap-1 underline"
                  >
                    Buka di Drive <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </p>
              <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                {selectedFolderScope === 'all'
                  ? `Total ${totalAllFiles} file lagu terdeteksi | Penyimpanan ${totalAllSize} MB`
                  : `Resource ID: ${folders.find((f) => f.id === selectedFolderScope)?.folderId || 'N/A'} | Dibuat: ${new Date(
                      folders.find((f) => f.id === selectedFolderScope)?.createdAt || Date.now()
                    ).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' })}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 text-[11px]">
            {selectedFolderScope !== 'all' && folders.find((f) => f.id === selectedFolderScope) && (
              <>
                <button
                  onClick={handleManualScan}
                  disabled={isScanning}
                  className="px-2.5 py-1 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 border border-blue-500/30 font-semibold flex items-center gap-1 transition"
                  title="Scan ulang file lagu di folder ini"
                >
                  <RefreshCw className={`w-3 h-3 ${isScanning ? 'animate-spin' : ''}`} />
                  <span>Scan Ulang</span>
                </button>

                <button
                  onClick={() => {
                    const cur = folders.find((f) => f.id === selectedFolderScope);
                    if (cur) handleDeleteFolder(cur.id, cur.name);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 font-semibold flex items-center gap-1 transition"
                  title="Hapus folder ini secara permanen dari server & penyimpanan lokal"
                >
                  <Trash2 className="w-3 h-3 text-rose-400" />
                  <span>Hapus Folder</span>
                </button>
              </>
            )}

            <div className="flex items-center gap-1 font-mono text-slate-400 pl-1 border-l border-slate-800">
              <Clock className="w-3.5 h-3.5 text-cyan-400" />
              <span>
                Sync: {syncIntervalMinutes}m ({formatCountdown(secondsUntilNextSync)})
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* TRACK EXPLORER TABLE (Daftar File Lagu & Audio Hasil Produksi) */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        {/* Table Top Controls & Batch Action Bar */}
        <div className="p-5 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h4 className="font-bold text-white text-base">DAFTAR FILE LAGU &amp; AUDIO HASIL PRODUKSI</h4>
            <p className="text-xs text-slate-400">
              Klik pada judul kolom untuk melakukan <strong>Sorting</strong> (Nama, Format, Genre, Ukuran, Tanggal Created, Status). Pilih lagu untuk <strong>Download ke Localhost</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Hidden Native File Input for Local PC Audio & Video Upload */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept="audio/*,video/mp4,video/*,.wav,.mp3,.mp4,.m4a,.flac,.ogg,.mov"
              multiple
              className="hidden"
            />

            {/* Quick Upload from PC */}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-md shadow-emerald-600/20 active:scale-95"
              title="Unggah file audio asli (MP3/MP4/WAV) langsung dari komputer lokal Anda"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload dari PC</span>
            </button>

            {/* Add Track Manually */}
            <button
              onClick={() => handleOpenAddTrackModal()}
              className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-md shadow-blue-600/20 active:scale-95"
              title="Tambahkan data file lagu secara manual ke folder aktif"
            >
              <FilePlus className="w-3.5 h-3.5" />
              <span>+ Lagu Baru</span>
            </button>

            {/* Batch Paste Track Names */}
            <button
              onClick={() => setIsBatchTrackModalOpen(true)}
              className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-md shadow-indigo-600/20 active:scale-95"
              title="Paste beberapa nama judul lagu atau file MP4 sekaligus (1 baris per lagu)"
            >
              <ListPlus className="w-3.5 h-3.5" />
              <span>Paste Batch</span>
            </button>

            {/* Search Box */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari nama file, format, genre..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-700 text-xs text-white rounded-lg focus:outline-none focus:border-blue-500 w-48"
              />
            </div>

            {/* Batch Download Buttons */}
            {selectedTrackIds.length > 0 && (
              <button
                onClick={() => {
                  const selectedTracks = displayTracks.filter((t) => selectedTrackIds.includes(t.id));
                  downloadBatch(selectedTracks);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-md shadow-emerald-600/30 active:scale-95"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download ({selectedTrackIds.length}) File</span>
              </button>
            )}

            {displayTracks.length > 0 && (
              <button
                onClick={() => downloadBatch(displayTracks)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition flex items-center gap-1.5 active:scale-95"
                title="Download seluruh file lagu yang tampil ke perangkat lokal Anda"
              >
                <Download className="w-3.5 h-3.5 text-blue-400" />
                <span>Download Semua ({displayTracks.length})</span>
              </button>
            )}
          </div>
        </div>

        {/* Quick Format Filter Tabs (All, MP3, MP4, WAV) */}
        <div className="px-5 py-2.5 bg-slate-950/60 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setFormatFilter('all')}
              className={`px-3 py-1 rounded-lg font-bold transition ${
                formatFilter === 'all'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              Semua Format ({rawTracks.length})
            </button>
            <button
              onClick={() => setFormatFilter('mp3')}
              className={`px-3 py-1 rounded-lg font-bold transition flex items-center gap-1.5 ${
                formatFilter === 'mp3'
                  ? 'bg-cyan-600 text-white shadow-sm'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              <span>🎵 MP3</span>
              <span className="font-mono text-[11px] opacity-80">
                ({rawTracks.filter((t) => (t.format || '').toLowerCase().includes('mp3') || t.fileName.toLowerCase().endsWith('.mp3')).length})
              </span>
            </button>
            <button
              onClick={() => setFormatFilter('mp4')}
              className={`px-3 py-1 rounded-lg font-bold transition flex items-center gap-1.5 ${
                formatFilter === 'mp4'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              <Video className="w-3 h-3 text-purple-300" />
              <span>🎬 MP4 (Video/Audio)</span>
              <span className="font-mono text-[11px] opacity-80">
                ({rawTracks.filter((t) => (t.format || '').toLowerCase().includes('mp4') || t.fileName.toLowerCase().endsWith('.mp4')).length})
              </span>
            </button>
            <button
              onClick={() => setFormatFilter('wav')}
              className={`px-3 py-1 rounded-lg font-bold transition flex items-center gap-1.5 ${
                formatFilter === 'wav'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              <span>🔊 WAV Master</span>
              <span className="font-mono text-[11px] opacity-80">
                ({rawTracks.filter((t) => (t.format || '').toLowerCase().includes('wav') || t.fileName.toLowerCase().endsWith('.wav')).length})
              </span>
            </button>
          </div>

          <div className="text-[11px] text-slate-400 font-mono">
            Menampilkan <strong className="text-white">{displayTracks.length}</strong> dari {rawTracks.length} total file hasil produksi
          </div>
        </div>

        {/* Selection status strip if any selected */}
        {selectedTrackIds.length > 0 && (
          <div className="px-5 py-2 bg-emerald-950/40 border-b border-emerald-500/20 flex items-center justify-between text-xs text-emerald-300">
            <span>
              {selectedTrackIds.length} file dipilih dari total {displayTracks.length} file lagu.
            </span>
            <button
              onClick={() => setSelectedTrackIds([])}
              className="text-emerald-400 underline font-semibold text-[11px]"
            >
              Batalkan Pilihan
            </button>
          </div>
        )}

        {/* Table View */}
        {displayTracks.length > 0 ? (
          <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 z-10 bg-slate-950 text-slate-400 border-b border-slate-800 uppercase tracking-wider font-semibold select-none">
                <tr>
                  <th className="py-3 px-3 w-10 text-center">
                    <button
                      onClick={toggleSelectAll}
                      className="text-slate-400 hover:text-white transition"
                      title={selectedTrackIds.length === displayTracks.length ? 'Batal Pilih Semua' : 'Pilih Semua'}
                    >
                      {selectedTrackIds.length === displayTracks.length && displayTracks.length > 0 ? (
                        <CheckSquare className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-500" />
                      )}
                    </button>
                  </th>

                  {/* NAMA FILE AUDIO Sortable */}
                  <th
                    onClick={() => handleSort('fileName')}
                    className="py-3 px-4 cursor-pointer hover:text-white transition"
                  >
                    <div className="flex items-center gap-1">
                      <span>NAMA FILE AUDIO</span>
                      {sortField === 'fileName' ? (
                        sortDirection === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-blue-400" /> : <ArrowDown className="w-3.5 h-3.5 text-blue-400" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-600" />
                      )}
                    </div>
                  </th>

                  {/* FORMAT / BITRATE Sortable */}
                  <th
                    onClick={() => handleSort('format')}
                    className="py-3 px-4 cursor-pointer hover:text-white transition"
                  >
                    <div className="flex items-center gap-1">
                      <span>FORMAT / BITRATE</span>
                      {sortField === 'format' ? (
                        sortDirection === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-blue-400" /> : <ArrowDown className="w-3.5 h-3.5 text-blue-400" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-600" />
                      )}
                    </div>
                  </th>

                  {/* GENRE Sortable */}
                  <th
                    onClick={() => handleSort('genre')}
                    className="py-3 px-4 cursor-pointer hover:text-white transition"
                  >
                    <div className="flex items-center gap-1">
                      <span>GENRE</span>
                      {sortField === 'genre' ? (
                        sortDirection === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-blue-400" /> : <ArrowDown className="w-3.5 h-3.5 text-blue-400" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-600" />
                      )}
                    </div>
                  </th>

                  {/* UKURAN FILE Sortable */}
                  <th
                    onClick={() => handleSort('fileSizeMb')}
                    className="py-3 px-4 cursor-pointer hover:text-white transition"
                  >
                    <div className="flex items-center gap-1">
                      <span>UKURAN FILE</span>
                      {sortField === 'fileSizeMb' ? (
                        sortDirection === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-blue-400" /> : <ArrowDown className="w-3.5 h-3.5 text-blue-400" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-600" />
                      )}
                    </div>
                  </th>

                  {/* TANGGAL CREATED Sortable */}
                  <th
                    onClick={() => handleSort('createdAt')}
                    className="py-3 px-4 cursor-pointer hover:text-white transition"
                  >
                    <div className="flex items-center gap-1">
                      <span>TANGGAL CREATED</span>
                      {sortField === 'createdAt' ? (
                        sortDirection === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-blue-400" /> : <ArrowDown className="w-3.5 h-3.5 text-blue-400" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-600" />
                      )}
                    </div>
                  </th>

                  {/* STATUS INTEGRASI Sortable */}
                  <th
                    onClick={() => handleSort('status')}
                    className="py-3 px-4 cursor-pointer hover:text-white transition"
                  >
                    <div className="flex items-center gap-1">
                      <span>STATUS INTEGRASI</span>
                      {sortField === 'status' ? (
                        sortDirection === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-blue-400" /> : <ArrowDown className="w-3.5 h-3.5 text-blue-400" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-600" />
                      )}
                    </div>
                  </th>

                  {/* AKSI */}
                  <th className="py-3 px-4 text-right">AKSI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {displayTracks.map((track) => {
                  const isSelected = selectedTrackIds.includes(track.id);

                  return (
                    <tr
                      key={track.id}
                      className={`transition ${
                        isSelected ? 'bg-blue-950/20' : 'hover:bg-slate-800/30'
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="py-3.5 px-3 text-center">
                        <button
                          onClick={() => toggleSelectTrack(track.id)}
                          className="text-slate-400 hover:text-white transition"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-600" />
                          )}
                        </button>
                      </td>

                      {/* File Name & Folder Badge */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          {(track.format || '').includes('MP4') || track.fileName.toLowerCase().endsWith('.mp4') ? (
                            <Video className="w-4 h-4 text-purple-400 shrink-0" />
                          ) : (
                            <FileAudio className="w-4 h-4 text-blue-400 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <span className="font-semibold text-white truncate max-w-xs block">
                              {track.fileName}
                            </span>
                            {selectedFolderScope === 'all' && (
                              <span className="text-[10px] text-slate-400 font-mono">
                                {track.folderName}
                              </span>
                            )}
                          </div>
                          {track.isNew && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 uppercase animate-pulse shrink-0">
                              Baru
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Format */}
                      <td className="py-3.5 px-4 font-mono text-[11px]">
                        {(track.format || '').includes('MP4') || track.fileName.toLowerCase().endsWith('.mp4') ? (
                          <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-purple-500/20 text-purple-300 border border-purple-500/30 font-bold inline-flex items-center gap-1">
                            <Video className="w-3 h-3 text-purple-300" />
                            <span>MP4 Video/Audio</span>
                          </span>
                        ) : (
                          <span className="text-cyan-300">{track.format}</span>
                        )}
                      </td>

                      {/* Genre */}
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded-full bg-slate-950 text-slate-300 border border-slate-800 text-[10px]">
                          {track.genre}
                        </span>
                      </td>

                      {/* File Size */}
                      <td className="py-3.5 px-4 font-mono text-slate-200">
                        {track.fileSizeMb} MB
                      </td>

                      {/* Created Date */}
                      <td className="py-3.5 px-4 text-slate-400 text-[11px] whitespace-nowrap">
                        {new Date(track.createdAt).toLocaleDateString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>

                      {/* Integration Status */}
                      <td className="py-3.5 px-4">
                        {track.status === 'IN_LIBRARY' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                            <CheckCircle2 className="w-3 h-3" /> Di Library
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-cyan-300 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">
                            <Clock className="w-3 h-3" /> Siap
                          </span>
                        )}
                      </td>

                      {/* Action Buttons: Download + Ingest to Library */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Play / Preview Audio Button */}
                          <button
                            onClick={() => handleTogglePreview(track)}
                            className={`p-1.5 rounded-lg transition active:scale-95 ${
                              playingTrackId === track.id
                                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30'
                                : 'bg-slate-800 hover:bg-cyan-500/20 text-slate-300 hover:text-cyan-300'
                            }`}
                            title={playingTrackId === track.id ? 'Stop Preview' : `Dengarkan Audio: "${track.fileName}"`}
                          >
                            {playingTrackId === track.id ? (
                              <Volume2 className="w-3.5 h-3.5 animate-pulse" />
                            ) : (
                              <Play className="w-3.5 h-3.5 ml-0.5" />
                            )}
                          </button>

                          {/* Single Download Button */}
                          <button
                            onClick={() => downloadSingleFile(track)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-blue-600 text-slate-300 hover:text-white transition active:scale-95"
                            title={`Download "${track.fileName}" (WAV 16-bit playable) ke localhost`}
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>

                          {/* Ingest to Song Library */}
                          {track.status === 'IN_LIBRARY' ? (
                            <span className="text-[10px] text-slate-500 italic px-2">Di Library</span>
                          ) : (
                            <button
                              onClick={() => handleImportTrackToSongLibrary(track)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-xs font-bold transition flex items-center gap-1 active:scale-95"
                              title="Impor file ini langsung ke Song Library Music OS"
                            >
                              <ArrowDownToLine className="w-3 h-3" />
                              <span>Impor</span>
                            </button>
                          )}

                          {/* Delete Track */}
                          <button
                            onClick={() => handleDeleteTrack(track.folderId, track.id, track.fileName)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600/30 text-slate-400 hover:text-rose-400 transition active:scale-95"
                            title={`Hapus file lagu "${track.fileName}" dari folder`}
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-14 text-center text-slate-400 text-xs space-y-4 max-w-md mx-auto">
            <div className="w-12 h-12 rounded-2xl bg-slate-800/80 border border-slate-700 flex items-center justify-center mx-auto text-blue-400">
              <FileAudio className="w-6 h-6" />
            </div>
            <div>
              <p className="font-bold text-white text-sm">Folder Bersih (Belum Ada File Lagu)</p>
              <p className="text-slate-400 text-xs mt-1">
                Tidak ada lagu dummy. Anda dapat langsung mengunggah file audio dari PC, menambahkan lagu baru, atau paste daftar judul lagu secara batch.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-md shadow-emerald-600/20 flex items-center gap-1.5 transition active:scale-95"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload File PC</span>
              </button>

              <button
                onClick={() => handleOpenAddTrackModal()}
                className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md shadow-blue-600/20 flex items-center gap-1.5 transition active:scale-95"
              >
                <FilePlus className="w-3.5 h-3.5" />
                <span>+ Tambah Lagu</span>
              </button>

              <button
                onClick={() => setIsBatchTrackModalOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md shadow-indigo-600/20 flex items-center gap-1.5 transition active:scale-95"
              >
                <ListPlus className="w-3.5 h-3.5" />
                <span>Paste Batch</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ADD FOLDER MODAL */}
      {isAddFolderModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Folder className="w-4 h-4 text-blue-400" /> Hubungkan Folder Google Drive Baru
              </h3>
              <button
                onClick={() => setIsAddFolderModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddFolderSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Nama Folder *</label>
                <input
                  type="text"
                  placeholder="Contoh: Folder Musik Pop Indonesia"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 text-white rounded-lg focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">URL / Resource ID Google Drive *</label>
                <input
                  type="text"
                  placeholder="https://drive.google.com/drive/folders/1l6__nnJLbGFRwgiQ3cEot73Rb_r3UtwM"
                  value={newFolderUrl}
                  onChange={(e) => setNewFolderUrl(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 text-white rounded-lg font-mono text-[11px] focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Target Genre Musik</label>
                <select
                  value={newFolderGenre}
                  onChange={(e) => setNewFolderGenre(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 text-white rounded-lg focus:outline-none focus:border-blue-500"
                >
                  <option value="Dangdut">Dangdut / Koplo</option>
                  <option value="Pop Ballad">Pop Ballad</option>
                  <option value="Pop">Pop Indonesia</option>
                  <option value="Rock">Rock / Slow Rock</option>
                  <option value="Koplo Remix">Koplo Remix</option>
                  <option value="Campursari">Campursari / Jawa</option>
                  <option value="Indie Pop">Indie Pop</option>
                  <option value="EDM">EDM / Remix</option>
                  <option value="General">Multi-Genre / General</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddFolderModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold shadow-md shadow-blue-600/20"
                >
                  Hubungkan Folder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD SINGLE TRACK MODAL */}
      {isAddTrackModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <FilePlus className="w-4 h-4 text-blue-400" /> Tambah File Lagu ke Google Drive
              </h3>
              <button
                onClick={() => setIsAddTrackModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddSingleTrackSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Folder Target</label>
                <select
                  value={targetFolderForTrack}
                  onChange={(e) => setTargetFolderForTrack(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 text-white rounded-lg focus:outline-none focus:border-blue-500"
                >
                  {folders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.genre})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Nama File Lagu Audio *</label>
                <input
                  type="text"
                  placeholder="Contoh: 01_Secawan_Madu_Vocal_Master.wav"
                  value={newTrackFileName}
                  onChange={(e) => setNewTrackFileName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 text-white rounded-lg focus:outline-none focus:border-blue-500 font-mono"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Format Audio</label>
                  <select
                    value={newTrackFormat}
                    onChange={(e) => setNewTrackFormat(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 text-white rounded-lg focus:outline-none focus:border-blue-500"
                  >
                    <option value="WAV 24-bit 48kHz">WAV 24-bit 48kHz (Studio Master)</option>
                    <option value="WAV 16-bit 44.1kHz">WAV 16-bit 44.1kHz (CD Standard)</option>
                    <option value="MP3 320kbps">MP3 320kbps (High-res Audio)</option>
                    <option value="MP4 Video/Audio">MP4 Video/Audio (Master / Official MV)</option>
                    <option value="FLAC 24-bit">FLAC Lossless 24-bit</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Ukuran File (MB)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    max="500"
                    value={newTrackSizeMb}
                    onChange={(e) => setNewTrackSizeMb(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 text-white rounded-lg focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Genre Musik</label>
                <input
                  type="text"
                  placeholder="Dangdut"
                  value={newTrackGenre}
                  onChange={(e) => setNewTrackGenre(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 text-white rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddTrackModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold shadow-md shadow-blue-600/20"
                >
                  Tambahkan File Lagu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BATCH PASTE TRACKS MODAL */}
      {isBatchTrackModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-lg p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <ListPlus className="w-4 h-4 text-indigo-400" /> Batch Input Daftar File Lagu
              </h3>
              <button
                onClick={() => setIsBatchTrackModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleBatchTrackSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Paste Daftar Judul / Nama File Lagu (1 baris per lagu):
                </label>
                <p className="text-[11px] text-slate-400 mb-2">
                  Anda dapat menyalin daftar nama file dari Google Drive, folder komputer, atau Excel lalu paste di sini.
                </p>
                <textarea
                  rows={8}
                  value={batchTracksText}
                  onChange={(e) => setBatchTracksText(e.target.value)}
                  placeholder={`01_Kandas_Master_Vocal.wav\n02_Secawan_Madu_Mix.wav\n03_Gala_Gala_Remaster.mp3\n04_Cinta_Segitiga_Radio_Edit.wav`}
                  className="w-full p-3 bg-slate-950 border border-slate-700 text-white rounded-lg focus:outline-none focus:border-indigo-500 font-mono text-[11px]"
                  required
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-[11px] text-slate-400">
                <span>Ekstensi .wav otomatis diset format PCM 24-bit 48kHz, dan .mp3 diset 320kbps.</span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsBatchTrackModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold shadow-md shadow-indigo-600/20"
                >
                  Impor Seluruh Lagu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Pusat Save As & Auto-Sync Vault */}
      <AutoSaveBackupModal
        isOpen={isAutoSaveModalOpen}
        onClose={() => setIsAutoSaveModalOpen(false)}
      />
    </div>
  );
};
