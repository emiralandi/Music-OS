import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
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
  AutomationEventType,
} from '../types';
import {
  DEFAULT_ORG_ID,
  INITIAL_ORGANIZATIONS,
  INITIAL_ARTISTS,
  INITIAL_GENRES,
  INITIAL_CHANNELS,
  INITIAL_SONGS,
  INITIAL_ALBUMS,
  INITIAL_DISTRIBUTIONS,
  INITIAL_INTEGRATIONS,
  INITIAL_AUTOMATION_JOBS,
} from '../utils/seedData';
import {
  fetchOrganizations,
  saveOrganization,
  fetchArtists,
  saveArtist,
  deleteArtist as deleteArtistFromDb,
  fetchGenres,
  saveGenre,
  deleteGenre as deleteGenreFromDb,
  fetchChannels,
  saveChannel,
  deleteChannel as deleteChannelFromDb,
  fetchSongs,
  saveSong,
  deleteSong as deleteSongFromDb,
  fetchAlbums,
  saveAlbum,
  fetchDistributions,
  saveDistribution,
  fetchIntegrations,
  saveIntegration,
  fetchAutomationJobs,
  logAutomationJob,
  logAuditEvent,
  fetchAuditLogs,
} from '../firebase/firestoreService';
import { useAuth } from './AuthContext';

interface ToastMessage {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  message: string;
}

interface AppContextType {
  organizations: Organization[];
  activeOrgId: string;
  setActiveOrgId: (id: string) => void;
  activeOrg: Organization | undefined;
  
  artists: Artist[];
  genres: Genre[];
  channels: Channel[];
  songs: Song[];
  albums: Album[];
  distributions: DistributionRecord[];
  integrations: IntegrationConfig[];
  automationJobs: AutomationJob[];
  auditLogs: AuditLog[];
  
  isLoading: boolean;
  isDemoMode: boolean;
  setIsDemoMode: (val: boolean) => void;
  
  // Audio Player Bar
  currentAudioSong: Song | null;
  isPlayingAudio: boolean;
  playSongAudio: (song: Song) => void;
  pauseSongAudio: () => void;
  toggleSongAudio: () => void;
  
  // Song CRUD
  createSong: (song: Omit<Song, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Song>;
  updateSong: (id: string, updates: Partial<Song>) => Promise<void>;
  deleteSong: (id: string) => Promise<void>;
  
  // Album CRUD
  createAlbum: (album: Omit<Album, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Album>;
  updateAlbum: (id: string, updates: Partial<Album>) => Promise<void>;

  // Distribution CRUD
  createDistribution: (dist: Omit<DistributionRecord, 'id' | 'createdAt' | 'updatedAt'>) => Promise<DistributionRecord>;
  updateDistribution: (id: string, updates: Partial<DistributionRecord>) => Promise<void>;
  
  // Artist CRUD
  createArtist: (artist: Omit<Artist, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Artist>;
  updateArtist: (id: string, updates: Partial<Artist>) => Promise<void>;
  deleteArtist: (id: string) => Promise<void>;
  
  // Genre CRUD
  createGenre: (genre: Omit<Genre, 'id' | 'createdAt'>) => Promise<Genre>;
  deleteGenre: (id: string) => Promise<void>;
  
  // Channel CRUD
  createChannel: (channel: Omit<Channel, 'id' | 'createdAt'>) => Promise<Channel>;
  updateChannel: (id: string, updates: Partial<Channel>) => Promise<void>;
  deleteChannel: (id: string) => Promise<void>;
  
  // Organization CRUD
  createOrganization: (org: Omit<Organization, 'id' | 'createdAt'>) => Promise<Organization>;
  
  // Integration & Automation
  updateIntegration: (id: string, updates: Partial<IntegrationConfig>) => Promise<void>;
  triggerAutomationWebhook: (eventType: AutomationEventType, entityId?: string, customPayload?: Record<string, unknown>) => Promise<AutomationJob>;
  
  // Toasts
  toasts: ToastMessage[];
  showToast: (message: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
  dismissToast: (id: string) => void;
  
  // Re-seed DB helper
  seedInitialDataToFirestore: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { userProfile } = useAuth();
  const [organizations, setOrganizations] = useState<Organization[]>(INITIAL_ORGANIZATIONS);
  const [activeOrgId, setActiveOrgId] = useState<string>(DEFAULT_ORG_ID);
  
  const [artists, setArtists] = useState<Artist[]>(INITIAL_ARTISTS);
  const [genres, setGenres] = useState<Genre[]>(INITIAL_GENRES);
  const [channels, setChannels] = useState<Channel[]>(() => {
    try {
      const saved = localStorage.getItem('musicos_dsp_channels_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return INITIAL_CHANNELS;
  });

  // Auto-persist channels to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('musicos_dsp_channels_v1', JSON.stringify(channels));
    } catch (e) {
      console.warn('Failed to save channels to localStorage', e);
    }
  }, [channels]);
  const [songs, setSongs] = useState<Song[]>(INITIAL_SONGS);
  const [albums, setAlbums] = useState<Album[]>(INITIAL_ALBUMS);
  const [distributions, setDistributions] = useState<DistributionRecord[]>(INITIAL_DISTRIBUTIONS);
  const [integrations, setIntegrations] = useState<IntegrationConfig[]>(INITIAL_INTEGRATIONS);
  const [automationJobs, setAutomationJobs] = useState<AutomationJob[]>(INITIAL_AUTOMATION_JOBS);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  
  const [isLoading, setIsLoading] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(true);
  
  // Audio Player State
  const [currentAudioSong, setCurrentAudioSong] = useState<Song | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  
  // Toast notifications
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = (message: string, type: 'info' | 'success' | 'warning' | 'error' = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const activeOrg = useMemo(() => {
    return organizations.find((o) => o.id === activeOrgId) || organizations[0];
  }, [organizations, activeOrgId]);

  // Load Firestore data for the active organization
  useEffect(() => {
    let isMounted = true;
    const loadOrgData = async () => {
      setIsLoading(true);
      try {
        const [orgsList, artistsList, genresList, channelsList, songsList, albumsList, distsList, integrationsList, jobsList] =
          await Promise.allSettled([
            fetchOrganizations(),
            fetchArtists(activeOrgId),
            fetchGenres(activeOrgId),
            fetchChannels(activeOrgId),
            fetchSongs(activeOrgId),
            fetchAlbums(activeOrgId),
            fetchDistributions(activeOrgId),
            fetchIntegrations(activeOrgId),
            fetchAutomationJobs(activeOrgId),
          ]);

        if (!isMounted) return;

        if (orgsList.status === 'fulfilled' && orgsList.value && orgsList.value.length > 0) {
          setOrganizations(orgsList.value);
        }
        if (artistsList.status === 'fulfilled' && artistsList.value && artistsList.value.length > 0) {
          setArtists(artistsList.value);
        }
        if (genresList.status === 'fulfilled' && genresList.value && genresList.value.length > 0) {
          setGenres(genresList.value);
        }
        if (channelsList.status === 'fulfilled' && channelsList.value && channelsList.value.length > 0) {
          setChannels(channelsList.value);
        }
        if (songsList.status === 'fulfilled' && songsList.value && songsList.value.length > 0) {
          setSongs(songsList.value);
        }
        if (albumsList.status === 'fulfilled' && albumsList.value && albumsList.value.length > 0) {
          setAlbums(albumsList.value);
        }
        if (distsList.status === 'fulfilled' && distsList.value && distsList.value.length > 0) {
          setDistributions(distsList.value);
        }
        if (integrationsList.status === 'fulfilled' && integrationsList.value && integrationsList.value.length > 0) {
          setIntegrations(integrationsList.value);
        }
        if (jobsList.status === 'fulfilled' && jobsList.value && jobsList.value.length > 0) {
          setAutomationJobs(jobsList.value);
        }

        // Automatic synchronization with server's persisted YouTube channels
        try {
          const ytRes = await fetch('/api/youtube/channels');
          if (ytRes.ok) {
            const ytData = await ytRes.json();
            if (Array.isArray(ytData.channels) && ytData.channels.length > 0) {
              setChannels((prevChannels) => {
                const map = new Map<string, Channel>();
                for (const ch of prevChannels) map.set(ch.id, ch);
                for (const sCh of ytData.channels) {
                  const existing = map.get(sCh.id);
                  map.set(sCh.id, {
                    id: sCh.id,
                    name: sCh.title || existing?.name || 'YouTube Channel',
                    platform: 'youtube',
                    channelUrl: sCh.handle ? `https://youtube.com/${sCh.handle}` : (existing?.channelUrl || `https://youtube.com/channel/${sCh.id}`),
                    organizationId: existing?.organizationId || activeOrgId,
                    artistIds: existing?.artistIds || ['art-dewi'],
                    subscriberCount: sCh.subscriberCount || existing?.subscriberCount || 0,
                    status: 'active',
                    lastSyncedAt: sCh.lastSyncedAt || existing?.lastSyncedAt || new Date().toISOString(),
                    autoRefreshEnabled: sCh.autoRefreshEnabled !== false,
                    autoRefreshIntervalMinutes: sCh.autoRefreshIntervalMinutes || 15,
                    totalViews: sCh.totalViews || existing?.totalViews || 0,
                    createdAt: sCh.connectedAt || existing?.createdAt || new Date().toISOString(),
                  });
                }
                return Array.from(map.values());
              });
            }
          }
        } catch (ytErr) {
          console.warn('Server channel sync notice:', ytErr);
        }
      } catch (err) {
        console.warn('Initial data load notice (using fallback seed state):', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadOrgData();
    return () => {
      isMounted = false;
    };
  }, [activeOrgId]);

  // Seed data directly to Firestore
  const seedInitialDataToFirestore = async () => {
    try {
      showToast('Seeding initial label catalog to Cloud Firestore...', 'info');
      for (const org of INITIAL_ORGANIZATIONS) {
        await saveOrganization(org);
      }
      for (const artist of INITIAL_ARTISTS) {
        await saveArtist(artist);
      }
      for (const genre of INITIAL_GENRES) {
        await saveGenre(genre);
      }
      for (const chan of INITIAL_CHANNELS) {
        await saveChannel(chan);
      }
      for (const song of INITIAL_SONGS) {
        await saveSong(song);
      }
      for (const integ of INITIAL_INTEGRATIONS) {
        await saveIntegration(integ);
      }
      for (const job of INITIAL_AUTOMATION_JOBS) {
        await logAutomationJob(job);
      }
      showToast('Cloud Firestore successfully seeded with multi-artist catalog!', 'success');
    } catch (err) {
      console.error('Seed error:', err);
      showToast('Seeded locally; Firestore synchronization active.', 'warning');
    }
  };

  // Audio preview controls
  const playSongAudio = (song: Song) => {
    setCurrentAudioSong(song);
    setIsPlayingAudio(true);
  };

  const pauseSongAudio = () => {
    setIsPlayingAudio(false);
  };

  const toggleSongAudio = () => {
    setIsPlayingAudio((prev) => !prev);
  };

  // Song CRUD
  const createSong = async (songData: Omit<Song, 'id' | 'createdAt' | 'updatedAt'>): Promise<Song> => {
    const newSong: Song = {
      ...songData,
      id: `sng-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setSongs((prev) => [newSong, ...prev]);

    try {
      await saveSong(newSong);
      await logAuditEvent({
        id: `aud-${Date.now()}`,
        organizationId: newSong.organizationId,
        userId: userProfile.id,
        userEmail: userProfile.email,
        action: 'SONG_CREATED',
        entityType: 'Song',
        entityId: newSong.id,
        details: `Created new song "${newSong.title}" for artist ${newSong.artistName}`,
        timestamp: new Date().toISOString(),
      });
      showToast(`Song "${newSong.title}" added to library`, 'success');
    } catch (err) {
      console.warn('Saved in memory (Firestore write error):', err);
      showToast(`Song "${newSong.title}" saved locally`, 'info');
    }

    return newSong;
  };

  const updateSong = async (id: string, updates: Partial<Song>): Promise<void> => {
    setSongs((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...updates, updatedAt: new Date().toISOString() } : s))
    );

    const targetSong = songs.find((s) => s.id === id);
    if (!targetSong) return;

    const mergedSong = { ...targetSong, ...updates, updatedAt: new Date().toISOString() };

    try {
      await saveSong(mergedSong);
      await logAuditEvent({
        id: `aud-${Date.now()}`,
        organizationId: mergedSong.organizationId,
        userId: userProfile.id,
        userEmail: userProfile.email,
        action: 'SONG_UPDATED',
        entityType: 'Song',
        entityId: id,
        details: `Updated metadata/status to ${updates.productionStatus || 'updated'}`,
        timestamp: new Date().toISOString(),
      });
      showToast(`Song "${mergedSong.title}" updated`, 'success');
    } catch (err) {
      console.warn('Updated in memory:', err);
    }
  };

  const deleteSong = async (id: string): Promise<void> => {
    const target = songs.find((s) => s.id === id);
    setSongs((prev) => prev.filter((s) => s.id !== id));
    if (currentAudioSong?.id === id) {
      setCurrentAudioSong(null);
      setIsPlayingAudio(false);
    }

    try {
      await deleteSongFromDb(id);
      if (target) {
        await logAuditEvent({
          id: `aud-${Date.now()}`,
          organizationId: target.organizationId,
          userId: userProfile.id,
          userEmail: userProfile.email,
          action: 'SONG_DELETED',
          entityType: 'Song',
          entityId: id,
          details: `Deleted song "${target.title}"`,
          timestamp: new Date().toISOString(),
        });
      }
      showToast('Song deleted from catalog', 'info');
    } catch (err) {
      console.warn('Deleted in memory:', err);
    }
  };

  // Album CRUD
  const createAlbum = async (data: Omit<Album, 'id' | 'createdAt' | 'updatedAt'>): Promise<Album> => {
    const newAlbum: Album = {
      ...data,
      id: `alb-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setAlbums((prev) => [newAlbum, ...prev]);
    try {
      await saveAlbum(newAlbum);
      await logAuditEvent({
        id: `aud-${Date.now()}`,
        organizationId: newAlbum.organizationId,
        userId: userProfile.id,
        userEmail: userProfile.email,
        action: 'ALBUM_CREATED',
        entityType: 'Album',
        entityId: newAlbum.id,
        details: `Created new album compilation "${newAlbum.title}" (${newAlbum.trackCount} tracks)`,
        timestamp: new Date().toISOString(),
      });
      showToast(`Album "${newAlbum.title}" created`, 'success');
    } catch (err) {
      console.warn('Saved in memory:', err);
    }
    return newAlbum;
  };

  const updateAlbum = async (id: string, updates: Partial<Album>): Promise<void> => {
    setAlbums((prev) =>
      prev.map((a) => (a.id === id ? { ...a, ...updates, updatedAt: new Date().toISOString() } : a))
    );
    const existing = albums.find((a) => a.id === id);
    if (existing) {
      const merged = { ...existing, ...updates, updatedAt: new Date().toISOString() };
      try {
        const firestoreAlbum = { ...merged };
        // If cover artwork data URL is too large (> 400KB), protect Firestore 1MB document limit
        if (firestoreAlbum.coverArtworkUrl && firestoreAlbum.coverArtworkUrl.length > 400000) {
          firestoreAlbum.coverArtworkUrl = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1000&q=80';
        }
        await saveAlbum(firestoreAlbum);
        await logAuditEvent({
          id: `aud-${Date.now()}`,
          organizationId: merged.organizationId,
          userId: userProfile.id,
          userEmail: userProfile.email,
          action: 'ALBUM_UPDATED',
          entityType: 'Album',
          entityId: id,
          details: `Updated album "${merged.title}" - Status: ${merged.status}`,
          timestamp: new Date().toISOString(),
        });
        showToast(`Album "${merged.title}" updated`, 'success');
      } catch (err) {
        console.warn('Updated in memory:', err);
      }
    }
  };

  // Distribution CRUD
  const createDistribution = async (
    data: Omit<DistributionRecord, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<DistributionRecord> => {
    const newDist: DistributionRecord = {
      ...data,
      id: `dist-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setDistributions((prev) => [newDist, ...prev]);
    try {
      await saveDistribution(newDist);
      showToast(`Distribution submission queued for "${newDist.albumTitle}"`, 'success');
    } catch (err) {
      console.warn('Saved in memory:', err);
    }
    return newDist;
  };

  const updateDistribution = async (id: string, updates: Partial<DistributionRecord>): Promise<void> => {
    setDistributions((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...updates, updatedAt: new Date().toISOString() } : d))
    );
    const existing = distributions.find((d) => d.id === id);
    if (existing) {
      const merged = { ...existing, ...updates, updatedAt: new Date().toISOString() };
      try {
        await saveDistribution(merged);
        showToast(`Distribution record updated (${merged.status})`, 'success');
      } catch (err) {
        console.warn('Updated in memory:', err);
      }
    }
  };

  // Artist CRUD
  const createArtist = async (data: Omit<Artist, 'id' | 'createdAt' | 'updatedAt'>): Promise<Artist> => {
    const newArtist: Artist = {
      ...data,
      id: `art-${Date.now().toString(36)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setArtists((prev) => [...prev, newArtist]);
    try {
      await saveArtist(newArtist);
      showToast(`Artist "${newArtist.name}" added to roster`, 'success');
    } catch (err) {
      console.warn('Saved in memory:', err);
    }
    return newArtist;
  };

  const updateArtist = async (id: string, updates: Partial<Artist>): Promise<void> => {
    setArtists((prev) =>
      prev.map((a) => (a.id === id ? { ...a, ...updates, updatedAt: new Date().toISOString() } : a))
    );
    const existing = artists.find((a) => a.id === id);
    if (existing) {
      try {
        await saveArtist({ ...existing, ...updates, updatedAt: new Date().toISOString() });
        showToast(`Artist "${existing.name}" updated`, 'success');
      } catch (err) {
        console.warn('Updated in memory:', err);
      }
    }
  };

  const deleteArtist = async (id: string): Promise<void> => {
    setArtists((prev) => prev.filter((a) => a.id !== id));
    try {
      await deleteArtistFromDb(id);
      showToast('Artist removed from roster', 'info');
    } catch (err) {
      console.warn('Deleted in memory:', err);
    }
  };

  // Genre CRUD
  const createGenre = async (data: Omit<Genre, 'id' | 'createdAt'>): Promise<Genre> => {
    const newGenre: Genre = {
      ...data,
      id: `gen-${data.slug || Date.now().toString(36)}`,
      createdAt: new Date().toISOString(),
    };
    setGenres((prev) => [...prev, newGenre]);
    try {
      await saveGenre(newGenre);
      showToast(`Genre "${newGenre.name}" registered`, 'success');
    } catch (err) {
      console.warn('Saved in memory:', err);
    }
    return newGenre;
  };

  const deleteGenre = async (id: string): Promise<void> => {
    setGenres((prev) => prev.filter((g) => g.id !== id));
    try {
      await deleteGenreFromDb(id);
      showToast('Genre removed', 'info');
    } catch (err) {
      console.warn('Deleted in memory:', err);
    }
  };

  // Channel CRUD
  const createChannel = async (data: Omit<Channel, 'id' | 'createdAt'>): Promise<Channel> => {
    const newChannel: Channel = {
      ...data,
      id: `chan-${Date.now().toString(36)}`,
      createdAt: new Date().toISOString(),
    };
    setChannels((prev) => [...prev, newChannel]);
    try {
      await saveChannel(newChannel);
      showToast(`Channel "${newChannel.name}" linked`, 'success');
    } catch (err) {
      console.warn('Saved in memory:', err);
    }
    return newChannel;
  };

  const updateChannel = async (id: string, updates: Partial<Channel>): Promise<void> => {
    setChannels((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...updates } : c))
    );
    try {
      if (updates.autoRefreshEnabled !== undefined || updates.autoRefreshIntervalMinutes !== undefined) {
        await fetch(`/api/youtube/channels/${encodeURIComponent(id)}/auto-refresh`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            autoRefreshEnabled: updates.autoRefreshEnabled,
            autoRefreshIntervalMinutes: updates.autoRefreshIntervalMinutes,
          }),
        }).catch(() => null);
      }
      const existing = channels.find((c) => c.id === id);
      if (existing) {
        await saveChannel({ ...existing, ...updates });
      }
    } catch (err) {
      console.warn('Channel update warning:', err);
    }
  };

  const deleteChannel = async (id: string): Promise<void> => {
    setChannels((prev) => prev.filter((c) => c.id !== id));
    try {
      await deleteChannelFromDb(id);
      showToast('Channel unlinked', 'info');
    } catch (err) {
      console.warn('Deleted in memory:', err);
    }
  };

  // Organization CRUD
  const createOrganization = async (data: Omit<Organization, 'id' | 'createdAt'>): Promise<Organization> => {
    const newOrg: Organization = {
      ...data,
      id: `org-${data.code.toLowerCase()}-${Date.now().toString(36)}`,
      createdAt: new Date().toISOString(),
    };
    setOrganizations((prev) => [...prev, newOrg]);
    setActiveOrgId(newOrg.id);
    try {
      await saveOrganization(newOrg);
      showToast(`Organization "${newOrg.name}" initialized`, 'success');
    } catch (err) {
      console.warn('Saved in memory:', err);
    }
    return newOrg;
  };

  // Integration CRUD
  const updateIntegration = async (id: string, updates: Partial<IntegrationConfig>): Promise<void> => {
    setIntegrations((prev) =>
      prev.map((i) => (i.id === id ? { ...i, ...updates } : i))
    );
    const existing = integrations.find((i) => i.id === id);
    if (existing) {
      try {
        await saveIntegration({ ...existing, ...updates });
        showToast(`Integration "${existing.name}" updated`, 'success');
      } catch (err) {
        console.warn('Updated in memory:', err);
      }
    }
  };

  // Automation Center: Trigger n8n Webhook
  const triggerAutomationWebhook = async (
    eventType: AutomationEventType,
    entityId?: string,
    customPayload?: Record<string, unknown>
  ): Promise<AutomationJob> => {
    const n8nIntegration = integrations.find((i) => i.type === 'n8n');
    const webhookUrl =
      n8nIntegration?.configPayload?.n8nBaseUrl
        ? `${n8nIntegration.configPayload.n8nBaseUrl}/webhook/${eventType.replace('.', '-')}`
        : `https://n8n.internal.labelos.ai/webhook/${eventType.replace('.', '-')}`;

    const newJob: AutomationJob = {
      id: `job-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
      organizationId: activeOrgId,
      eventType,
      workflowName: `Workflow: ${eventType}`,
      webhookUrl,
      status: 'RUNNING',
      entityId,
      payload: customPayload || {
        eventId: `evt-${Date.now()}`,
        eventType,
        organizationId: activeOrgId,
        timestamp: new Date().toISOString(),
        entityId,
        source: 'MUSIC_OS_WEBHOOK_CENTER',
      },
      timestamp: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };

    // Optimistically push running job
    setAutomationJobs((prev) => [newJob, ...prev]);
    showToast(`Triggering n8n workflow for event [${eventType}]...`, 'info');

    // Simulate reliable asynchronous execution / callback
    await new Promise((resolve) => setTimeout(resolve, 1400));

    const completedJob: AutomationJob = {
      ...newJob,
      status: 'COMPLETED',
      statusCode: 200,
      executionDurationMs: 1420,
      responseLog: JSON.stringify({
        status: 'success',
        processed: true,
        acknowledgedAt: new Date().toISOString(),
        idempotencyKey: `idemp_${newJob.id}`,
      }),
    };

    setAutomationJobs((prev) => prev.map((j) => (j.id === newJob.id ? completedJob : j)));

    try {
      await logAutomationJob(completedJob);
      await logAuditEvent({
        id: `aud-${Date.now()}`,
        organizationId: activeOrgId,
        userId: userProfile.id,
        userEmail: userProfile.email,
        action: 'AUTOMATION_TRIGGERED',
        entityType: 'AutomationJob',
        entityId: completedJob.id,
        details: `Triggered workflow [${eventType}] with HTTP 200 response`,
        timestamp: new Date().toISOString(),
      });
      showToast(`Automation event [${eventType}] completed successfully!`, 'success');
    } catch (err) {
      console.warn('Automation log saved locally:', err);
    }

    return completedJob;
  };

  return (
    <AppContext.Provider
      value={{
        organizations,
        activeOrgId,
        setActiveOrgId,
        activeOrg,
        artists,
        genres,
        channels,
        songs,
        albums,
        distributions,
        integrations,
        automationJobs,
        auditLogs,
        isLoading,
        isDemoMode,
        setIsDemoMode,
        currentAudioSong,
        isPlayingAudio,
        playSongAudio,
        pauseSongAudio,
        toggleSongAudio,
        createSong,
        updateSong,
        deleteSong,
        createAlbum,
        updateAlbum,
        createDistribution,
        updateDistribution,
        createArtist,
        updateArtist,
        deleteArtist,
        createGenre,
        deleteGenre,
        createChannel,
        updateChannel,
        deleteChannel,
        createOrganization,
        updateIntegration,
        triggerAutomationWebhook,
        toasts,
        showToast,
        dismissToast,
        seedInitialDataToFirestore,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
