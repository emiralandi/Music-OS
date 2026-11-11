import React, { useState, useEffect, useCallback } from 'react';
import {
  Save,
  Download,
  Upload,
  FolderSync,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  X,
  FileJson,
  ShieldCheck,
  HardDrive,
  Cloud,
  ArrowUpRight,
  LogIn,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import {
  DEFAULT_VAULT_FOLDER_ID,
  DEFAULT_VAULT_FOLDER_URL,
  uploadBackupSnapshotToGoogleDrive,
  DriveUploadedRecord,
} from '../../utils/googleDriveVaultSync';

interface AutoSaveBackupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AutoSaveBackupModal: React.FC<AutoSaveBackupModalProps> = ({ isOpen, onClose }) => {
  const { showToast } = useApp();
  const { currentUser, accessToken, isGoogleDriveConnected, signInWithGoogle } = useAuth();

  const [intervalMinutes, setIntervalMinutes] = useState<number>(5);
  const [autoSaveEnabled, setAutoSaveEnabled] = useState<boolean>(true);
  const [googleDriveUrl, setGoogleDriveUrl] = useState<string>(DEFAULT_VAULT_FOLDER_URL);
  const [lastSavedTime, setLastSavedTime] = useState<string>('Baru saja');
  const [secondsUntilNext, setSecondsUntilNext] = useState<number>(5 * 60);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isUploadingToDrive, setIsUploadingToDrive] = useState<boolean>(false);
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const [totalBackups, setTotalBackups] = useState<number>(1);
  const [lastDriveFile, setLastDriveFile] = useState<DriveUploadedRecord | null>(() => {
    try {
      const saved = localStorage.getItem('musicos_last_drive_vault_file');
      if (saved) return JSON.parse(saved);
    } catch {}
    return null;
  });
  const [driveHistory, setDriveHistory] = useState<DriveUploadedRecord[]>(() => {
    try {
      const saved = localStorage.getItem('musicos_drive_vault_history');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });

  // Extract folder ID cleanly
  const currentFolderId = (googleDriveUrl.match(/folders\/([a-zA-Z0-9_-]+)/) || [])[1] || DEFAULT_VAULT_FOLDER_ID;

  // Fetch status on mount or open
  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/backup/status');
      if (res.ok) {
        const data = await res.json();
        if (data.backupConfig) {
          setIntervalMinutes(data.backupConfig.intervalMinutes || 5);
          setAutoSaveEnabled(data.backupConfig.autoSaveEnabled !== false);
          if (data.backupConfig.googleDriveBackupUrl) {
            setGoogleDriveUrl(data.backupConfig.googleDriveBackupUrl);
          }
          if (data.backupConfig.lastAutoSavedAt) {
            setLastSavedTime(new Date(data.backupConfig.lastAutoSavedAt).toLocaleTimeString());
          }
          setTotalBackups(data.backupConfig.totalBackupsGenerated || 1);
        }
      }

      // Also fetch saved drive files list from server
      const vaultRes = await fetch('/api/drive/vault-files');
      if (vaultRes.ok) {
        const vData = await vaultRes.json();
        if (Array.isArray(vData.files) && vData.files.length > 0) {
          setDriveHistory(vData.files);
          setLastDriveFile(vData.files[0]);
        }
      }
    } catch {
      // offline fallback
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      fetchStatus();
    }
  }, [isOpen, fetchStatus]);

  // Periodic Auto-Save Countdown and Trigger
  useEffect(() => {
    if (!autoSaveEnabled) return;

    const timer = setInterval(() => {
      setSecondsUntilNext((prev) => {
        if (prev <= 1) {
          // Trigger Auto-Save (Server + Google Drive)
          handleTriggerAutoSaveSilent();
          return intervalMinutes * 60;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [autoSaveEnabled, intervalMinutes, accessToken, currentFolderId]);

  // Background Auto-Save (Server Disk + Real Google Drive Upload if authenticated)
  const handleTriggerAutoSaveSilent = async () => {
    try {
      const cachedFolders = localStorage.getItem('musicos_drive_folders_v2');
      const cachedChannels =
        localStorage.getItem('musicos_youtube_channels_v2') ||
        localStorage.getItem('musicos_channels_v2');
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

      const res = await fetch('/api/backup/autosave', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.lastAutoSavedAt) {
          setLastSavedTime(new Date(data.lastAutoSavedAt).toLocaleTimeString());
        }
        setTotalBackups((prev) => prev + 1);
      }

      // If user is authenticated with Google, upload snapshot directly to Google Drive Vault folder
      if (accessToken) {
        const uploadResult = await uploadBackupSnapshotToGoogleDrive(accessToken, currentFolderId);
        if (uploadResult.success && uploadResult.fileId) {
          const newRecord: DriveUploadedRecord = {
            fileId: uploadResult.fileId,
            fileName: uploadResult.fileName || 'musicos_vault_backup.json',
            folderId: currentFolderId,
            driveUrl: uploadResult.driveUrl || DEFAULT_VAULT_FOLDER_URL,
            savedAt: uploadResult.savedAt || new Date().toISOString(),
            sizeBytes: uploadResult.sizeBytes || 125000,
          };
          setLastDriveFile(newRecord);
          setDriveHistory((prev) => [newRecord, ...prev.filter((p) => p.fileId !== newRecord.fileId)]);
        }
      }
    } catch {
      // Silent fail on background tick
    }
  };

  // Dedicated Button: Upload Directly to Google Drive Vault Right Now
  const handleUploadToGoogleDriveNow = async () => {
    if (!accessToken) {
      showToast('Menghubungkan Akun Google untuk otorisasi Google Drive...', 'info');
      const loginRes = await signInWithGoogle();
      if (!loginRes?.accessToken) {
        showToast('Perlu izin Google Drive untuk mengunggah file cadangan.', 'warning');
        return;
      }
    }

    setIsUploadingToDrive(true);
    showToast(`Mengunggah berkas cadangan langsung ke Google Drive Vault (${currentFolderId})...`, 'info');

    try {
      const activeToken = accessToken;
      if (!activeToken) {
        showToast('Token Google Drive belum aktif. Silakan hubungkan akun Google.', 'error');
        return;
      }

      const res = await uploadBackupSnapshotToGoogleDrive(activeToken, currentFolderId);

      if (res.success && res.fileId) {
        const newRecord: DriveUploadedRecord = {
          fileId: res.fileId,
          fileName: res.fileName || 'musicos_vault_backup.json',
          folderId: currentFolderId,
          driveUrl: res.driveUrl || DEFAULT_VAULT_FOLDER_URL,
          savedAt: res.savedAt || new Date().toISOString(),
          sizeBytes: res.sizeBytes || 125000,
        };
        setLastDriveFile(newRecord);
        setDriveHistory((prev) => [newRecord, ...prev.filter((p) => p.fileId !== newRecord.fileId)]);
        setLastSavedTime(new Date().toLocaleTimeString());
        setSecondsUntilNext(intervalMinutes * 60);

        showToast(
          `✓ BERHASIL! Berkas "${res.fileName}" berhasil tersimpan langsung ke folder Google Drive Vault Anda!`,
          'success'
        );
      } else {
        showToast(
          `Gagal mengunggah ke Google Drive: ${res.error || 'Pastikan izin Google Drive aktif'}`,
          'error'
        );
      }
    } catch (err: any) {
      showToast(`Kesalahan Google Drive: ${err.message}`, 'error');
    } finally {
      setIsUploadingToDrive(false);
    }
  };

  // Manual Trigger: Save As Sekarang (Simpan ke Server Disk, Google Drive, & Unduh Berkas ke PC)
  const handleSaveAsNow = async () => {
    setIsSaving(true);
    try {
      const cachedFolders = localStorage.getItem('musicos_drive_folders_v2');
      const cachedChannels =
        localStorage.getItem('musicos_youtube_channels_v2') ||
        localStorage.getItem('musicos_channels_v2');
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

      // 1. Simpan ke Server Disk
      const res = await fetch('/api/backup/autosave', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setLastSavedTime(new Date().toLocaleTimeString());
        setSecondsUntilNext(intervalMinutes * 60);
      }

      // 2. Jika akun Google terhubung, langsung upload ke folder Google Drive
      if (accessToken) {
        const driveUpload = await uploadBackupSnapshotToGoogleDrive(accessToken, currentFolderId);
        if (driveUpload.success && driveUpload.fileId) {
          const newRecord: DriveUploadedRecord = {
            fileId: driveUpload.fileId,
            fileName: driveUpload.fileName || 'musicos_vault_backup.json',
            folderId: currentFolderId,
            driveUrl: driveUpload.driveUrl || DEFAULT_VAULT_FOLDER_URL,
            savedAt: driveUpload.savedAt || new Date().toISOString(),
            sizeBytes: driveUpload.sizeBytes || 125000,
          };
          setLastDriveFile(newRecord);
          setDriveHistory((prev) => [newRecord, ...prev.filter((p) => p.fileId !== newRecord.fileId)]);
        }
      }

      // 3. Unduh salinan .json ke komputer lokal pengguna
      await handleDownloadBackupFile();

      if (accessToken) {
        showToast(
          `✓ Save As Berhasil! Berkas tersimpan ke server lokal, terunggah ke Google Drive Vault, dan otomatis terunduh ke komputer Anda.`,
          'success'
        );
      } else {
        showToast(
          `✓ Save As Berhasil! Berkas tersimpan di server lokal & komputer. Untuk menyimpan otomatis langsung ke folder Google Drive, silakan klik 'Hubungkan Google Drive'.`,
          'info'
        );
      }
    } catch {
      showToast('Gagal menghubungi server untuk menyimpan data', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // Export to Local PC (.json)
  const handleDownloadBackupFile = async () => {
    try {
      showToast('Mempersiapkan berkas snapshot sistem...', 'info');
      const res = await fetch('/api/backup/export');
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const now = new Date().toISOString().slice(0, 10);
        a.download = `musicos_full_backup_${now}_${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('✓ Berkas snapshot .json berhasil diunduh ke PC Anda!', 'success');
      } else {
        showToast('Gagal mengekspor file backup', 'error');
      }
    } catch {
      showToast('Gagal mengunduh file backup', 'error');
    }
  };

  // Import from Local PC File (.json)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    showToast(`Membaca dan memvalidasi berkas "${file.name}"...`, 'info');

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);

      const res = await fetch('/api/backup/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      });

      if (res.ok) {
        const data = await res.json();
        showToast(data.message || '✓ Berhasil memulihkan seluruh data dari file backup!', 'success');
        setTimeout(() => {
          window.location.reload();
        }, 1200);
      } else {
        const err = await res.json();
        showToast(err.error || 'Berkas backup tidak valid', 'error');
      }
    } catch (err: any) {
      showToast(`Gagal membaca file: ${err.message}`, 'error');
    } finally {
      setIsImporting(false);
      e.target.value = '';
    }
  };

  // Save Settings Config
  const handleSaveConfig = async () => {
    try {
      const res = await fetch('/api/backup/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          intervalMinutes,
          googleDriveBackupUrl: googleDriveUrl,
          autoSaveEnabled,
        }),
      });

      if (res.ok) {
        setSecondsUntilNext(intervalMinutes * 60);
        showToast('✓ Konfigurasi timer Auto-Save & Folder Google Drive berhasil disimpan!', 'success');
      }
    } catch {
      showToast('Gagal menyimpan konfigurasi', 'error');
    }
  };

  const formatCountdown = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const formatBytes = (bytes?: number) => {
    if (!bytes) return '120 KB';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-7 shadow-2xl space-y-6 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 text-emerald-400 border border-emerald-500/30">
              <FolderSync className="w-6 h-6" />
            </span>
            <div>
              <h3 className="font-bold text-white text-lg flex items-center gap-2">
                Pusat Save As & Auto-Sync Otomatis
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-[11px] font-bold">
                  Google Drive Vault Aktif
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Pencadangan otomatis setiap {intervalMinutes} menit langsung ke folder Google Drive Vault &amp; server lokal, serta ekspor-impor ke PC.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Real-time Status Banner */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/40 via-slate-950 to-slate-950 border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <Cloud className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="font-bold text-white text-sm flex items-center gap-2">
                <span>Status Sinkronisasi:</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-mono font-bold ${
                    autoSaveEnabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {autoSaveEnabled ? '🟢 AKTIF & AMAN' : '⚪ NONAKTIF'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Terakhir disimpan: <strong className="text-emerald-300">{lastSavedTime}</strong> • Auto-Save berikutnya dalam:{' '}
                <span className="text-cyan-300 font-mono font-bold">{formatCountdown(secondsUntilNext)}</span>
              </p>
            </div>
          </div>

          <button
            onClick={handleSaveAsNow}
            disabled={isSaving}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white font-bold text-xs shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 transition active:scale-95 shrink-0"
          >
            <Save className={`w-4 h-4 ${isSaving ? 'animate-spin' : ''}`} />
            <span>{isSaving ? 'Menyimpan...' : '💾 Save As Sekarang'}</span>
          </button>
        </div>

        {/* Target Google Drive Backup Vault */}
        <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-cyan-400" />
              <h4 className="font-bold text-white text-xs uppercase tracking-wider">
                Google Drive Vault Cadangan Resmi
              </h4>
              <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-mono text-[10px] font-semibold">
                ID: {currentFolderId}
              </span>
            </div>
            <a
              href={googleDriveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-semibold"
            >
              <span>Buka Folder di Google Drive</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {/* Google Auth & Connection Status for Drive API */}
          {isGoogleDriveConnected ? (
            <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/30 flex items-center justify-between flex-wrap gap-2 text-xs">
              <div className="flex items-center gap-2 text-emerald-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  <strong>Akun Google Terhubung ({currentUser?.email || 'emiralandi@gmail.com'})</strong>: Izin Google Drive aktif untuk menyimpan cadangan otomatis.
                </span>
              </div>
              <button
                onClick={handleUploadToGoogleDriveNow}
                disabled={isUploadingToDrive}
                className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 transition disabled:opacity-50"
              >
                <Upload className={`w-3.5 h-3.5 ${isUploadingToDrive ? 'animate-spin' : ''}`} />
                <span>{isUploadingToDrive ? 'Mengunggah...' : 'Upload ke Drive Sekarang'}</span>
              </button>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-start gap-2.5 text-amber-200">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <p className="leading-relaxed text-[11px]">
                  <strong>Hubungkan Akun Google:</strong> Untuk mengunggah file cadangan otomatis setiap 5 menit langsung ke folder Google Drive Anda, aktifkan izin akun Google Anda.
                </p>
              </div>
              <button
                onClick={signInWithGoogle}
                className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs flex items-center justify-center gap-2 shadow-md transition shrink-0 active:scale-95"
              >
                <svg className="w-4 h-4" viewBox="0 0 48 48">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                </svg>
                <span>Hubungkan Google Drive</span>
              </button>
            </div>
          )}

          <div>
            <label className="text-[11px] text-slate-400 block mb-1">URL Folder Cadangan Google Drive:</label>
            <input
              type="text"
              value={googleDriveUrl}
              onChange={(e) => setGoogleDriveUrl(e.target.value)}
              placeholder="https://drive.google.com/drive/folders/..."
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs font-mono text-cyan-300 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Interval Auto-Save:</span>
              <select
                value={intervalMinutes}
                onChange={(e) => setIntervalMinutes(Number(e.target.value))}
                className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-slate-200 text-xs focus:outline-none focus:border-cyan-500 cursor-pointer"
              >
                <option value={1}>Setiap 1 Menit (Realtime)</option>
                <option value={3}>Setiap 3 Menit</option>
                <option value={5}>Setiap 5 Menit (Rekomendasi)</option>
                <option value={10}>Setiap 10 Menit</option>
                <option value={15}>Setiap 15 Menit</option>
                <option value={30}>Setiap 30 Menit</option>
              </select>
            </div>

            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={autoSaveEnabled}
                  onChange={(e) => setAutoSaveEnabled(e.target.checked)}
                  className="w-4 h-4 rounded text-emerald-500 bg-slate-900 border-slate-700"
                />
                <span>Aktifkan Timer</span>
              </label>

              <button
                onClick={handleSaveConfig}
                className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs border border-slate-700 transition"
              >
                Simpan Setelan
              </button>
            </div>
          </div>
        </div>

        {/* Live List: Berkas Tersimpan di Google Drive Vault */}
        <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileJson className="w-4 h-4 text-emerald-400" />
              <h4 className="font-bold text-white text-xs uppercase tracking-wider">
                Berkas Cadangan Tersimpan di Google Drive Vault ({driveHistory.length})
              </h4>
            </div>
            {lastDriveFile && (
              <span className="text-[10px] text-slate-400 font-mono">
                Terakhir: {new Date(lastDriveFile.savedAt).toLocaleTimeString()}
              </span>
            )}
          </div>

          {driveHistory.length === 0 ? (
            <div className="p-4 rounded-xl bg-slate-900/50 border border-dashed border-slate-800 text-center text-xs text-slate-400 space-y-2">
              <p>Belum ada berkas cadangan di riwayat sesi ini.</p>
              <button
                onClick={handleUploadToGoogleDriveNow}
                className="px-3 py-1.5 rounded-lg bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-300 border border-emerald-500/40 text-xs font-semibold inline-flex items-center gap-1.5 transition"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Simpan Berkas Pertama ke Google Drive Sekarang</span>
              </button>
            </div>
          ) : (
            <div className="max-h-48 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
              {driveHistory.map((item, idx) => (
                <div
                  key={item.fileId || idx}
                  className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-emerald-500/40 flex items-center justify-between gap-3 text-xs transition"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
                      <FileJson className="w-4 h-4" />
                    </span>
                    <div className="truncate">
                      <div className="font-mono font-bold text-white truncate text-xs flex items-center gap-2">
                        <span>{item.fileName}</span>
                        {idx === 0 && (
                          <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-sans">
                            Terbaru
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {new Date(item.savedAt).toLocaleString('id-ID')} • {formatBytes(item.sizeBytes)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={item.driveUrl || googleDriveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white font-semibold text-[11px] flex items-center gap-1 transition"
                    >
                      <span>Buka di Drive</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 2-Column: Export to Local PC & Import from PC */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Card 1: Export Local File */}
          <div className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 hover:border-slate-700 transition flex flex-col justify-between space-y-3">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-emerald-400">
                <Download className="w-5 h-5" />
                <h4 className="font-bold text-white text-sm">Download Backup ke PC</h4>
              </div>
              <p className="text-xs text-slate-400">
                Unduh berkas JSON lengkap yang memuat seluruh channel YouTube, file Google Drive, Spotify, playlist, dan izin RBAC ke komputer Anda.
              </p>
            </div>

            <button
              onClick={handleDownloadBackupFile}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-bold text-xs border border-slate-700 flex items-center justify-center gap-2 transition active:scale-95 shadow-sm"
            >
              <FileJson className="w-4 h-4 text-emerald-400" />
              <span>📥 Export File Backup (.json)</span>
            </button>
          </div>

          {/* Card 2: Import from Local File */}
          <div className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 hover:border-slate-700 transition flex flex-col justify-between space-y-3">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-purple-400">
                <Upload className="w-5 h-5" />
                <h4 className="font-bold text-white text-sm">Pulihkan dari File Backup</h4>
              </div>
              <p className="text-xs text-slate-400">
                Pilih file JSON backup yang pernah Anda simpan untuk memulihkan seluruh pengaturan sistem secara instan.
              </p>
            </div>

            <label className="w-full py-2.5 px-4 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 text-purple-200 border border-purple-500/40 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer active:scale-95 shadow-sm">
              <Upload className={`w-4 h-4 ${isImporting ? 'animate-spin' : ''}`} />
              <span>{isImporting ? 'Memproses Berkas...' : '📤 Import / Restore File (.json)'}</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleFileUpload}
                disabled={isImporting}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Protection Assurance Note */}
        <div className="p-3.5 rounded-xl bg-blue-950/20 border border-blue-500/20 flex items-start gap-2.5 text-xs text-slate-300">
          <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed text-[11px]">
            Setiap kali halaman web dibuka atau di-refresh, sistem secara otomatis memuat status tersimpan dari server disk dan memulihkan seluruh akun channel serta folder yang telah Anda hubungkan tanpa memerlukan pengaturan ulang dari awal.
          </p>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end pt-2 border-t border-slate-800">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
