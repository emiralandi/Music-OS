import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './config';
import {
  Organization,
  Artist,
  Genre,
  Channel,
  Song,
  Album,
  DistributionRecord,
  IntegrationConfig,
  AutomationJob,
  AuditLog,
  UserProfile,
} from '../types';

// ==========================================
// ORGANIZATIONS
// ==========================================

export async function fetchOrganizations(): Promise<Organization[]> {
  try {
    const snap = await getDocs(collection(db, 'organizations'));
    return snap.docs.map((d) => d.data() as Organization);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'organizations');
  }
}

export async function saveOrganization(org: Organization): Promise<void> {
  try {
    await setDoc(doc(db, 'organizations', org.id), org);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `organizations/${org.id}`);
  }
}

// ==========================================
// ARTISTS
// ==========================================

export async function fetchArtists(orgId: string): Promise<Artist[]> {
  try {
    const q = query(collection(db, 'artists'), where('organizationId', '==', orgId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Artist);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'artists');
  }
}

export async function saveArtist(artist: Artist): Promise<void> {
  try {
    await setDoc(doc(db, 'artists', artist.id), artist);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `artists/${artist.id}`);
  }
}

export async function deleteArtist(artistId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'artists', artistId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `artists/${artistId}`);
  }
}

// ==========================================
// GENRES
// ==========================================

export async function fetchGenres(orgId: string): Promise<Genre[]> {
  try {
    const q = query(collection(db, 'genres'), where('organizationId', '==', orgId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Genre);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'genres');
  }
}

export async function saveGenre(genre: Genre): Promise<void> {
  try {
    await setDoc(doc(db, 'genres', genre.id), genre);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `genres/${genre.id}`);
  }
}

export async function deleteGenre(genreId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'genres', genreId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `genres/${genreId}`);
  }
}

// ==========================================
// CHANNELS
// ==========================================

export async function fetchChannels(orgId: string): Promise<Channel[]> {
  try {
    const q = query(collection(db, 'channels'), where('organizationId', '==', orgId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Channel);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'channels');
  }
}

export async function saveChannel(channel: Channel): Promise<void> {
  try {
    await setDoc(doc(db, 'channels', channel.id), channel);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `channels/${channel.id}`);
  }
}

export async function deleteChannel(channelId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'channels', channelId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `channels/${channelId}`);
  }
}

// ==========================================
// SONGS (CENTRAL REPOSITORY)
// ==========================================

export async function fetchSongs(orgId: string): Promise<Song[]> {
  try {
    const q = query(collection(db, 'songs'), where('organizationId', '==', orgId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Song);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'songs');
  }
}

export async function saveSong(song: Song): Promise<void> {
  try {
    await setDoc(doc(db, 'songs', song.id), song);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `songs/${song.id}`);
  }
}

export async function updateSongStatus(songId: string, status: Song['productionStatus'], albumId?: string): Promise<void> {
  try {
    const payload: Partial<Song> = {
      productionStatus: status,
      updatedAt: new Date().toISOString(),
    };
    if (albumId !== undefined) {
      payload.albumId = albumId;
    }
    await updateDoc(doc(db, 'songs', songId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `songs/${songId}`);
  }
}

export async function deleteSong(songId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'songs', songId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `songs/${songId}`);
  }
}

// ==========================================
// ALBUMS
// ==========================================

export async function fetchAlbums(orgId: string): Promise<Album[]> {
  try {
    const q = query(collection(db, 'albums'), where('organizationId', '==', orgId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Album);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'albums');
  }
}

export async function saveAlbum(album: Album): Promise<void> {
  try {
    await setDoc(doc(db, 'albums', album.id), album);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `albums/${album.id}`);
  }
}

// ==========================================
// DISTRIBUTIONS
// ==========================================

export async function fetchDistributions(orgId: string): Promise<DistributionRecord[]> {
  try {
    const q = query(collection(db, 'distributions'), where('organizationId', '==', orgId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as DistributionRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'distributions');
  }
}

export async function saveDistribution(dist: DistributionRecord): Promise<void> {
  try {
    await setDoc(doc(db, 'distributions', dist.id), dist);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `distributions/${dist.id}`);
  }
}

// ==========================================
// INTEGRATIONS
// ==========================================

export async function fetchIntegrations(orgId: string): Promise<IntegrationConfig[]> {
  try {
    const q = query(collection(db, 'integrations'), where('organizationId', '==', orgId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as IntegrationConfig);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'integrations');
  }
}

export async function saveIntegration(integration: IntegrationConfig): Promise<void> {
  try {
    await setDoc(doc(db, 'integrations', integration.id), integration);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `integrations/${integration.id}`);
  }
}

// ==========================================
// AUTOMATION JOBS
// ==========================================

export async function fetchAutomationJobs(orgId: string, maxCount = 20): Promise<AutomationJob[]> {
  try {
    const q = query(
      collection(db, 'automationJobs'),
      where('organizationId', '==', orgId),
      limit(maxCount)
    );
    const snap = await getDocs(q);
    const jobs = snap.docs.map((d) => d.data() as AutomationJob);
    // Sort descending by timestamp in memory to avoid compound index requirements
    return jobs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'automationJobs');
  }
}

export async function logAutomationJob(job: AutomationJob): Promise<void> {
  try {
    await setDoc(doc(db, 'automationJobs', job.id), job);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `automationJobs/${job.id}`);
  }
}

// ==========================================
// AUDIT LOGS
// ==========================================

export async function logAuditEvent(audit: AuditLog): Promise<void> {
  try {
    await setDoc(doc(db, 'auditLogs', audit.id), audit);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `auditLogs/${audit.id}`);
  }
}

export async function fetchAuditLogs(orgId: string, maxCount = 30): Promise<AuditLog[]> {
  try {
    const q = query(
      collection(db, 'auditLogs'),
      where('organizationId', '==', orgId),
      limit(maxCount)
    );
    const snap = await getDocs(q);
    const logs = snap.docs.map((d) => d.data() as AuditLog);
    return logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'auditLogs');
  }
}

// ==========================================
// USER PROFILES
// ==========================================

export async function fetchUserProfile(userId: string): Promise<UserProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'users', userId));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${userId}`);
  }
}

export async function saveUserProfile(user: UserProfile): Promise<void> {
  try {
    await setDoc(doc(db, 'users', user.id), user);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.id}`);
  }
}

export async function fetchUsersByOrg(orgId: string): Promise<UserProfile[]> {
  try {
    const q = query(collection(db, 'users'), where('organizationId', '==', orgId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}
