/**
 * Google Drive Vault Sync Utility for MUSIC OS
 * Direct Integration with Google Drive API v3 (drive.file scope)
 * Target Vault Folder: 1Gn6ioYwT25f8BlLGq7e0Bo3RzBXAQTuL (Emir Andi)
 */

export const DEFAULT_VAULT_FOLDER_ID = '1Gn6ioYwT25f8BlLGq7e0Bo3RzBXAQTuL';
export const DEFAULT_VAULT_FOLDER_URL =
  'https://drive.google.com/drive/folders/1Gn6ioYwT25f8BlLGq7e0Bo3RzBXAQTuL?usp=sharing';

export interface DriveUploadedRecord {
  fileId: string;
  fileName: string;
  folderId: string;
  driveUrl: string;
  savedAt: string;
  sizeBytes: number;
}

/**
 * Gathers complete backup snapshot payload
 */
export async function gatherSystemSnapshotPayload(): Promise<any> {
  try {
    const res = await fetch('/api/backup/export');
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // fallback to local assembly
  }

  const cachedFolders = localStorage.getItem('musicos_drive_folders_v2');
  const cachedChannels =
    localStorage.getItem('musicos_youtube_channels_v2') ||
    localStorage.getItem('musicos_channels_v2');

  return {
    exportedAt: new Date().toISOString(),
    system: 'MUSIC OS — AI Music Label Platform',
    artist: 'Emir Andi (5oVx8Dq5D0tO7YzUlq4V6p)',
    driveFolders: cachedFolders ? JSON.parse(cachedFolders) : [],
    youtubeChannels: cachedChannels ? JSON.parse(cachedChannels) : [],
  };
}

/**
 * Uploads a JSON backup snapshot directly to the specified Google Drive folder
 * using Google Drive API v3 multipart upload.
 */
export async function uploadBackupSnapshotToGoogleDrive(
  token: string,
  folderId: string = DEFAULT_VAULT_FOLDER_ID,
  customPayload?: any
): Promise<{
  success: boolean;
  fileId?: string;
  fileName?: string;
  driveUrl?: string;
  savedAt?: string;
  sizeBytes?: number;
  error?: string;
}> {
  if (!token) {
    return {
      success: false,
      error: 'Token akses Google Drive belum tersedia. Silakan klik "Hubungkan Google Drive".',
    };
  }

  const cleanFolderId = folderId
    ? folderId.replace(/^.*folders\//, '').replace(/\?.*$/, '').trim()
    : DEFAULT_VAULT_FOLDER_ID;

  try {
    const snapshot = customPayload || (await gatherSystemSnapshotPayload());
    const jsonString = JSON.stringify(snapshot, null, 2);
    const sizeBytes = new Blob([jsonString]).size;

    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10);
    const timeStr = `${String(now.getHours()).padStart(2, '0')}-${String(now.getMinutes()).padStart(2, '0')}-${String(now.getSeconds()).padStart(2, '0')}`;
    const fileName = `musicos_vault_backup_${dateStr}_${timeStr}.json`;

    const metadata = {
      name: fileName,
      parents: [cleanFolderId],
      description: `Backup Snapshot Otomatis MUSIC OS — Google Drive Vault Cadangan Resmi Emir Andi (${now.toLocaleString('id-ID')})`,
      mimeType: 'application/json',
    };

    const boundary = '-------314159265358979323846';
    const delimiter = `\r\n--${boundary}\r\n`;
    const closeDelimiter = `\r\n--${boundary}--`;

    const multipartRequestBody =
      delimiter +
      'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
      JSON.stringify(metadata) +
      delimiter +
      'Content-Type: application/json\r\n\r\n' +
      jsonString +
      closeDelimiter;

    const driveRes = await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,webViewLink',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body: multipartRequestBody,
      }
    );

    if (!driveRes.ok) {
      const errorJson = await driveRes.json().catch(() => ({}));
      const errorMsg =
        errorJson?.error?.message ||
        `Google Drive API error: ${driveRes.status} ${driveRes.statusText}`;
      return { success: false, error: errorMsg };
    }

    const driveData = await driveRes.json();
    const fileId = driveData.id;
    const driveUrl =
      driveData.webViewLink || `https://drive.google.com/file/d/${fileId}/view`;

    const record: DriveUploadedRecord = {
      fileId,
      fileName,
      folderId: cleanFolderId,
      driveUrl,
      savedAt: now.toISOString(),
      sizeBytes,
    };

    // Store latest saved file info locally
    try {
      localStorage.setItem('musicos_last_drive_vault_file', JSON.stringify(record));
      const existingHistoryStr = localStorage.getItem('musicos_drive_vault_history');
      const existingHistory: DriveUploadedRecord[] = existingHistoryStr
        ? JSON.parse(existingHistoryStr)
        : [];
      existingHistory.unshift(record);
      localStorage.setItem(
        'musicos_drive_vault_history',
        JSON.stringify(existingHistory.slice(0, 30))
      );
    } catch {}

    // Notify backend server to register file in Google Drive folder records
    try {
      await fetch('/api/drive/vault-record', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record),
      });
    } catch {}

    return {
      success: true,
      fileId,
      fileName,
      driveUrl,
      savedAt: record.savedAt,
      sizeBytes,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err.message || 'Terjadi kesalahan saat mengunggah file ke Google Drive',
    };
  }
}

/**
 * Fetches real files list currently stored in the Google Drive Vault folder
 */
export async function fetchGoogleDriveVaultFolderFiles(
  token: string,
  folderId: string = DEFAULT_VAULT_FOLDER_ID
): Promise<Array<{ id: string; name: string; size?: string; createdTime: string; webViewLink?: string }>> {
  if (!token) return [];

  const cleanFolderId = folderId
    ? folderId.replace(/^.*folders\//, '').replace(/\?.*$/, '').trim()
    : DEFAULT_VAULT_FOLDER_ID;

  try {
    const q = encodeURIComponent(`'${cleanFolderId}' in parents and trashed = false`);
    const fields = encodeURIComponent('files(id, name, mimeType, size, createdTime, webViewLink)');
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${q}&fields=${fields}&orderBy=createdTime+desc&pageSize=30`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    if (res.ok) {
      const data = await res.json();
      return data.files || [];
    }
  } catch {
    // ignore
  }

  return [];
}
