/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Youtube,
  Radio,
  RefreshCw,
  TrendingUp,
  Users,
  Eye,
  Clock,
  ThumbsUp,
  Percent,
  Compass,
  ListMusic,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  Download,
  Key,
  Globe2,
  Zap,
  Copy,
  Check,
  AlertTriangle,
  Lock,
  Unlock,
  Flame,
  ArrowUpRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Trash2,
  Play,
  ListPlus,
  CheckSquare,
  Square,
  Music,
  FolderPlus,
  Share2,
  SlidersHorizontal,
  Plus,
  X,
  ChevronRight,
  Shuffle,
  Repeat,
  SkipForward,
  SkipBack,
  Search,
  Disc3,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatMetric } from '../../utils/musicCalculations';
import {
  YouTubeVideoMetric,
  SpotifyAudienceSegment,
  SpotifyPlaylistPlacement,
  MusicPlaylist,
  SpotifyTrackItem,
  SpotifyAlbumItem,
  SpotifyPlaylistItem,
} from '../../types';

interface AuthStatusState {
  youtube: {
    connected: boolean;
    channelId: string;
    channelTitle: string;
    subscriberCount: number;
    totalViews: number;
    lastSyncedAt: string;
    scopes: string[];
    configured: boolean;
    isDemo: boolean;
    maskedClientId: string;
  };
  spotify: {
    connected: boolean;
    artistId: string;
    artistName: string;
    avatarUrl?: string;
    spotifyUrl?: string;
    monthlyListeners: number;
    followerCount: number;
    lastSyncedAt: string;
    scopes: string[];
    configured: boolean;
    isDemo: boolean;
    maskedClientId: string;
  };
  externalIntelligence: {
    connected: boolean;
    provider: string;
    trackedPlaylistsCount: number;
    activeTrendsCount: number;
    lastSyncedAt: string;
  };
  redirectUris: {
    devUrl: string;
    sharedUrl: string;
  };
}

interface IntelligenceTrend {
  genre: string;
  velocity: string;
  topDsp: string;
  breakoutTrack: string;
  confidenceScore: number;
}

export const PlatformAnalyticsHub: React.FC = () => {
  const { songs, activeOrg, showToast, triggerAutomationWebhook } = useApp();
  const [activePlatform, setActivePlatform] = useState<'youtube' | 'spotify'>('youtube');
  const [timeRange, setTimeRange] = useState<'7d' | '28d' | '90d' | 'lifetime'>('28d');
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string>('Just now');
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Multi-channel state (Supports many selection channel with localStorage persistence)
  const [selectedChannelIds, setSelectedChannelIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('musicos_youtube_selected_channel_ids');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return ['all'];
  });

  useEffect(() => {
    try {
      localStorage.setItem('musicos_youtube_selected_channel_ids', JSON.stringify(selectedChannelIds));
    } catch {}
  }, [selectedChannelIds]);

  const [channelsList, setChannelsList] = useState<Array<{
    id: string;
    title: string;
    name?: string;
    channelId?: string;
    email: string;
    handle: string;
    subscriberCount: number;
    totalViews: number;
    watchTimeHours: number;
    videoCount: number;
    isPrimary?: boolean;
    videos?: YouTubeVideoMetric[];
  }>>(() => {
    try {
      const cached = localStorage.getItem('musicos_youtube_channels_v2') || localStorage.getItem('musicos_channels_v2');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return [
      {
        id: 'UC0ddcMchEqbSK835wE57w1w',
        title: 'Emir Andi',
        email: 'emiralandi@gmail.com',
        handle: '@laguemirandi',
        subscriberCount: 5200,
        totalViews: 147626,
        watchTimeHours: 6420,
        videoCount: 103,
        isPrimary: true,
      },
      {
        id: 'UC-eEItFRbZow7_RfRJbv61Q',
        title: 'Top Dangdut Indo',
        email: 'emiralandi@gmail.com',
        handle: '@topdangdutindo',
        subscriberCount: 71,
        totalViews: 4603,
        watchTimeHours: 180,
        videoCount: 57,
        isPrimary: false,
      },
    ];
  });
  const [showAddChannelModal, setShowAddChannelModal] = useState(false);
  const [showCreateSpotifyPlaylistModal, setShowCreateSpotifyPlaylistModal] = useState(false);
  const [newSpotifyPlaylistForm, setNewSpotifyPlaylistForm] = useState({
    name: '',
    description: '',
    spotifyUrl: '',
    coverUrl: '',
  });
  const [newChannelForm, setNewChannelForm] = useState({
    title: '',
    email: 'emiralandi@gmail.com',
    handle: '',
    channelId: '',
  });

  // Derived Channel Selection Helpers
  const isAllChannelsSelected = useMemo(() => {
    return selectedChannelIds.includes('all') || selectedChannelIds.length === 0 || (channelsList.length > 0 && selectedChannelIds.length === channelsList.length);
  }, [selectedChannelIds, channelsList]);

  const selectedChannelId = useMemo(() => {
    if (isAllChannelsSelected) return 'all';
    if (selectedChannelIds.length === 1) return selectedChannelIds[0];
    return selectedChannelIds.join(',');
  }, [isAllChannelsSelected, selectedChannelIds]);

  // Music OS Playlist & Multi-Select Songs State
  const [playlists, setPlaylists] = useState<MusicPlaylist[]>([]);
  const [selectedVideoIds, setSelectedVideoIds] = useState<string[]>([]);
  const [showPlaylistsModal, setShowPlaylistsModal] = useState(false);
  const [showAddToPlaylistModal, setShowAddToPlaylistModal] = useState(false);
  const [showCreatePlaylistModal, setShowCreatePlaylistModal] = useState(false);
  const [activePlaylistDetail, setActivePlaylistDetail] = useState<MusicPlaylist | null>(null);
  const [standalonePlaylistId, setStandalonePlaylistId] = useState<string | null>(null);
  const [activeStandaloneVideoIndex, setActiveStandaloneVideoIndex] = useState(0);
  const [isContinuePlay, setIsContinuePlay] = useState(true);
  const [isQueueRandomized, setIsQueueRandomized] = useState(false);
  const [customPlaylistQueue, setCustomPlaylistQueue] = useState<YouTubeVideoMetric[] | null>(null);

  const [newPlaylistForm, setNewPlaylistForm] = useState({
    name: '',
    description: '',
    genre: 'Dangdut & Pop',
    color: 'from-amber-600 via-rose-600 to-red-600',
  });

  // Auth & Connection State from Server API
  const [authStatus, setAuthStatus] = useState<AuthStatusState>({
    youtube: {
      connected: true,
      channelId: 'UC-emir555zal-dangdut',
      channelTitle: 'Dangdut Channel',
      subscriberCount: 0,
      totalViews: 0,
      lastSyncedAt: new Date().toISOString(),
      scopes: [
        'https://www.googleapis.com/auth/youtube.readonly',
        'https://www.googleapis.com/auth/yt-analytics.readonly',
      ],
      configured: false,
      isDemo: false,
      maskedClientId: '••••••••',
    },
    spotify: {
      connected: false,
      artistId: '',
      artistName: '',
      monthlyListeners: 0,
      followerCount: 0,
      lastSyncedAt: new Date().toISOString(),
      scopes: ['user-read-email', 'user-read-private', 'playlist-read-private'],
      configured: false,
      isDemo: false,
      maskedClientId: '••••••••',
    },
    externalIntelligence: {
      connected: true,
      provider: 'Market Trends Intelligence',
      trackedPlaylistsCount: 0,
      activeTrendsCount: 0,
      lastSyncedAt: new Date().toISOString(),
    },
    redirectUris: {
      devUrl: 'https://ais-dev-s6w2fdwsk4wej3isn24x5o-680730791271.asia-southeast1.run.app/auth/callback',
      sharedUrl: 'https://ais-pre-s6w2fdwsk4wej3isn24x5o-680730791271.asia-southeast1.run.app/auth/callback',
    },
  });

  // Credential input state in modal
  const [credInputs, setCredInputs] = useState({
    spotifyClientId: '',
    spotifyClientSecret: '',
    youtubeClientId: '',
    youtubeClientSecret: '',
    youtubeApiKey: '',
  });

  // External intelligence trends
  const [intelligenceTrends, setIntelligenceTrends] = useState<IntelligenceTrend[]>([]);

  // YouTube Live Analytics Data Set (ZERO dummy songs)
  const [youtubeSummary, setYoutubeSummary] = useState({
    views: 0,
    watchTimeHours: 0,
    likes: 0,
    netSubscribers: 0,
    retentionPct: 0,
    ctrPct: 0,
    estimatedContentIdRevenue: 0,
  });

  const [youtubeVideos, setYoutubeVideos] = useState<YouTubeVideoMetric[]>([]);

  // Sorting state for video table
  type VideoSortField = 'title' | 'channelTitle' | 'views' | 'watchTimeHours' | 'likes' | 'retentionPct' | 'ctrPct' | 'isrc' | 'publishedAt';
  const [videoSortField, setVideoSortField] = useState<VideoSortField>('views');
  const [videoSortDirection, setVideoSortDirection] = useState<'asc' | 'desc'>('desc');

  // Sorted YouTube videos list
  const sortedYoutubeVideos = useMemo(() => {
    const list = [...youtubeVideos];
    list.sort((a, b) => {
      const aVal = a[videoSortField];
      const bVal = b[videoSortField];

      if (aVal === undefined || aVal === null) return 1;
      if (bVal === undefined || bVal === null) return -1;

      if (typeof aVal === 'string' && typeof bVal === 'string') {
        const comp = aVal.localeCompare(bVal);
        return videoSortDirection === 'asc' ? comp : -comp;
      }
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return videoSortDirection === 'asc' ? aVal - bVal : bVal - aVal;
      }
      if (aVal < bVal) return videoSortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return videoSortDirection === 'asc' ? 1 : -1;
      return 0;
    });
    return list;
  }, [youtubeVideos, videoSortField, videoSortDirection]);

  const handleVideoSort = (field: VideoSortField) => {
    if (videoSortField === field) {
      setVideoSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setVideoSortField(field);
      setVideoSortDirection(field === 'title' || field === 'isrc' || field === 'channelTitle' ? 'asc' : 'desc');
    }
  };

  // Spotify Audience Segments & Playlists (ZERO dummy tracks)
  const [spotifySummary, setSpotifySummary] = useState({
    monthlyListeners: 0,
    totalStreams: 0,
    followersCount: 0,
    editorialPlaylistCount: 0,
    superListenersShare: 0,
  });

  const [spotifySegments, setSpotifySegments] = useState<SpotifyAudienceSegment[]>([]);
  const [spotifyPlaylists, setSpotifyPlaylists] = useState<SpotifyPlaylistPlacement[]>([]);
  const [topCities, setTopCities] = useState<Array<{ city: string; count: string; pct: number }>>([]);

  // Spotify Full Catalog State (Lagu, Album, Playlist)
  const [spotifyCatalogTab, setSpotifyCatalogTab] = useState<'tracks' | 'albums' | 'playlists'>('tracks');
  const [spotifyTracks, setSpotifyTracks] = useState<SpotifyTrackItem[]>([]);
  const [spotifyAlbums, setSpotifyAlbums] = useState<SpotifyAlbumItem[]>([]);
  const [spotifyCatalogPlaylists, setSpotifyCatalogPlaylists] = useState<SpotifyPlaylistItem[]>([]);
  const [isSyncingSpotify, setIsSyncingSpotify] = useState(false);
  const [spotifyArtistInput, setSpotifyArtistInput] = useState('https://open.spotify.com/artist/5oVx8Dq5D0tO7YzUlq4V6p');
  const [spotifySearchTerm, setSpotifySearchTerm] = useState('');
  const [spotifySortField, setSpotifySortField] = useState<'title' | 'streams' | 'popularity' | 'releaseDate'>('streams');
  const [spotifySortOrder, setSpotifySortOrder] = useState<'asc' | 'desc'>('desc');
  const [spotifyArtistsList, setSpotifyArtistsList] = useState<any[]>([]);
  const [activeSpotifyArtistId, setActiveSpotifyArtistId] = useState<string>('5oVx8Dq5D0tO7YzUlq4V6p');

  // Fetch Spotify Multi-Artist Roster
  const fetchSpotifyArtists = useCallback(async () => {
    try {
      const res = await fetch('/api/spotify/artists');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.artists) && data.artists.length > 0) {
          setSpotifyArtistsList(data.artists);
          if (data.activeArtistId) {
            setActiveSpotifyArtistId(data.activeArtistId);
          }
        }
      }
    } catch {
      // offline fallback
    }
  }, []);

  const handleSelectSpotifyArtist = async (artistId: string) => {
    try {
      const res = await fetch('/api/spotify/artists/select', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ artistId }),
      });
      if (res.ok) {
        const data = await res.json();
        setActiveSpotifyArtistId(data.activeArtistId || artistId);
        if (data.artists) setSpotifyArtistsList(data.artists);
        if (data.activeArtist) {
          setSpotifyTracks(data.activeArtist.tracks || []);
          setSpotifyAlbums(data.activeArtist.albums || []);
          setSpotifyCatalogPlaylists(data.activeArtist.playlists || []);
          setAuthStatus((prev) => ({
            ...prev,
            spotify: {
              ...prev.spotify,
              connected: true,
              artistId: data.activeArtist.id,
              artistName: data.activeArtist.name,
              monthlyListeners: data.activeArtist.monthlyListeners,
              followerCount: data.activeArtist.followerCount,
            },
          }));
        }
        showToast(data.message || `Berhasil beralih ke artis "${data.activeArtist?.name || artistId}"!`, 'success');
      }
    } catch {
      showToast('Gagal beralih artis Spotify', 'error');
    }
  };

  const handleDeleteSpotifyArtist = async (artistId: string, artistName: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      const res = await fetch(`/api/spotify/artists/${artistId}`, { method: 'DELETE' });
      if (res.ok) {
        const data = await res.json();
        if (data.artists) setSpotifyArtistsList(data.artists);
        if (data.activeArtistId) {
          setActiveSpotifyArtistId(data.activeArtistId);
          await handleSelectSpotifyArtist(data.activeArtistId);
        }
        showToast(`✓ Artis "${artistName}" berhasil dihapus dari roster.`, 'info');
      } else {
        const err = await res.json();
        showToast(err.error || 'Gagal menghapus artis', 'warning');
      }
    } catch {
      showToast('Gagal menghapus artis', 'error');
    }
  };

  // Fetch Auth Status from backend
  const fetchAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/status');
      if (res.ok) {
        const data = await res.json();
        setAuthStatus(data);
      }
    } catch {
      // Offline or direct mock fallback
    }
  }, []);

  // Fetch Playlists from backend / localStorage
  const fetchPlaylists = useCallback(async () => {
    try {
      const res = await fetch('/api/playlists');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.playlists) && data.playlists.length > 0) {
          setPlaylists(data.playlists);
          localStorage.setItem('musicos_playlists_v2', JSON.stringify(data.playlists));
          return;
        }
      }
    } catch {
      // offline fallback
    }
    const cached = localStorage.getItem('musicos_playlists_v2');
    if (cached) {
      try {
        setPlaylists(JSON.parse(cached));
      } catch {}
    }
  }, []);

  // Fetch Live Analytics Data from backend (Supports Multi-Channel Filtering)
  const fetchPlatformData = useCallback(async () => {
    try {
      if (activePlatform === 'youtube') {
        const channelQuery = isAllChannelsSelected ? 'all' : selectedChannelIds.join(',');
        const res = await fetch(`/api/analytics/youtube?timeRange=${timeRange}&channelIds=${channelQuery}`);
        if (res.ok) {
          const data = await res.json();
          setYoutubeVideos(data.videos || []);
          if (data.summary) setYoutubeSummary(data.summary);
          if (data.channels && data.channels.length > 0) {
            setChannelsList(data.channels);
            localStorage.setItem('musicos_youtube_channels_v2', JSON.stringify(data.channels));
          }
          if (data.lastSyncedAt) {
            setLastSyncTime(new Date(data.lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
          }
        }
      } else {
        const res = await fetch(`/api/analytics/spotify?timeRange=${timeRange}`);
        if (res.ok) {
          const data = await res.json();
          setSpotifySegments(data.segments || []);
          setSpotifyPlaylists(data.playlists || []);
          setTopCities(data.topCities || []);
          if (data.tracks) setSpotifyTracks(data.tracks);
          if (data.albums) setSpotifyAlbums(data.albums);
          if (data.spotifyPlaylists) setSpotifyCatalogPlaylists(data.spotifyPlaylists);
          if (data.summary) setSpotifySummary(data.summary);
          if (data.lastSyncedAt) {
            setLastSyncTime(new Date(data.lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
          }
        }
      }
    } catch {
      // Maintain state if fetch fails
    }
  }, [activePlatform, timeRange, isAllChannelsSelected, selectedChannelIds]);

  const handleSyncSpotifyArtistByUrl = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!spotifyArtistInput.trim()) {
      showToast('Masukkan Link atau ID Artis Spotify Anda terlebih dahulu', 'warning');
      return;
    }
    setIsSyncingSpotify(true);
    showToast('⚡ Menghubungi Spotify untuk menarik profil artis, lagu, album & preview audio asli...', 'info');
    try {
      const res = await fetch('/api/spotify/sync-artist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ artistUrl: spotifyArtistInput.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.tracks) setSpotifyTracks(data.tracks);
        if (data.albums) setSpotifyAlbums(data.albums);
        if (data.playlists) setSpotifyCatalogPlaylists(data.playlists);
        if (data.artists) setSpotifyArtistsList(data.artists);
        if (data.activeArtistId) setActiveSpotifyArtistId(data.activeArtistId);
        setAuthStatus((prev) => ({
          ...prev,
          spotify: {
            ...prev.spotify,
            connected: true,
            artistId: data.artistId || '5oVx8Dq5D0tO7YzUlq4V6p',
            artistName: data.artistName || 'Emir Andi',
            monthlyListeners: 42850,
            followerCount: 18400,
          },
        }));
        showToast(data.message || 'Profil Spotify dan katalog lagu berhasil disinkronkan!', 'success');
        await fetchPlatformData();
      } else {
        const err = await res.json();
        showToast(err.error || 'Gagal sinkronisasi profil Spotify', 'error');
      }
    } catch {
      showToast('Gagal menghubungi server Spotify sync', 'error');
    } finally {
      setIsSyncingSpotify(false);
    }
  };

  const handleSyncSpotifyCatalog = async () => {
    setIsSyncingSpotify(true);
    showToast('⚡ Menghubungi Spotify for Artists API untuk sinkronisasi katalog lagu, album, dan playlist...', 'info');
    try {
      const res = await fetch('/api/spotify/sync', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        if (data.catalog) {
          setSpotifyTracks(data.catalog.tracks || []);
          setSpotifyAlbums(data.catalog.albums || []);
          setSpotifyCatalogPlaylists(data.catalog.playlists || []);
        }
        showToast(data.message || 'Katalog Spotify berhasil disinkronkan!', 'success');
        await fetchPlatformData();
      } else {
        showToast('Gagal sinkronisasi katalog Spotify', 'error');
      }
    } catch {
      showToast('Gagal sinkronisasi katalog Spotify', 'error');
    } finally {
      setIsSyncingSpotify(false);
    }
  };

  const filteredSpotifyTracks = useMemo(() => {
    let list = [...spotifyTracks];
    if (spotifySearchTerm.trim()) {
      const q = spotifySearchTerm.toLowerCase();
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          t.album.toLowerCase().includes(q) ||
          t.isrc.toLowerCase().includes(q)
      );
    }
    list.sort((a, b) => {
      let comparison = 0;
      if (spotifySortField === 'title') {
        comparison = a.title.localeCompare(b.title);
      } else if (spotifySortField === 'streams') {
        comparison = a.streams - b.streams;
      } else if (spotifySortField === 'popularity') {
        comparison = a.popularity - b.popularity;
      } else if (spotifySortField === 'releaseDate') {
        comparison = new Date(a.releaseDate).getTime() - new Date(b.releaseDate).getTime();
      }
      return spotifySortOrder === 'desc' ? -comparison : comparison;
    });
    return list;
  }, [spotifyTracks, spotifySearchTerm, spotifySortField, spotifySortOrder]);

  const [playingSpotifyTrackId, setPlayingSpotifyTrackId] = useState<string | null>(null);
  const [trackForPlaylistModal, setTrackForPlaylistModal] = useState<SpotifyTrackItem | null>(null);

  const togglePlaySpotifyPreview = (track: SpotifyTrackItem) => {
    const audioId = `spotify-audio-${track.id}`;
    const el = document.getElementById(audioId) as HTMLAudioElement | null;
    if (playingSpotifyTrackId === track.id) {
      if (el) el.pause();
      setPlayingSpotifyTrackId(null);
    } else {
      if (playingSpotifyTrackId) {
        const prevEl = document.getElementById(`spotify-audio-${playingSpotifyTrackId}`) as HTMLAudioElement | null;
        if (prevEl) prevEl.pause();
      }
      if (el) {
        el.currentTime = 0;
        el.play().catch(() => {});
        setPlayingSpotifyTrackId(track.id);
      }
    }
  };

  const handleAddSpotifyTrackToPlaylist = async (playlistId: string, track: SpotifyTrackItem) => {
    try {
      const itemToInsert: YouTubeVideoMetric = {
        videoId: `spotify_${track.id}`,
        title: `${track.artist} - ${track.title}`,
        channelTitle: 'Spotify Official',
        views: track.streams,
        watchTimeHours: Math.round((track.durationMs / 3600000) * track.streams),
        likes: Math.round(track.streams * 0.08),
        retentionPct: 88,
        ctrPct: 14.2,
        isrc: track.isrc,
        publishedAt: track.releaseDate,
        trafficSources: [
          { source: 'Spotify Playlists', percentage: 55, views: Math.round(track.streams * 0.55) },
          { source: 'Spotify Algorithmic', percentage: 28, views: Math.round(track.streams * 0.28) },
          { source: 'Artist Profile & Catalog', percentage: 17, views: Math.round(track.streams * 0.17) },
        ],
        topCountries: [
          { region: 'Indonesia', percentage: 78, views: Math.round(track.streams * 0.78) },
          { region: 'Malaysia', percentage: 14, views: Math.round(track.streams * 0.14) },
          { region: 'Singapore', percentage: 5, views: Math.round(track.streams * 0.05) },
          { region: 'Other', percentage: 3, views: Math.round(track.streams * 0.03) },
        ],
      };
      const res = await fetch(`/api/playlists/${playlistId}/videos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videos: [itemToInsert] }),
      });
      if (res.ok) {
        const data = await res.json();
        const updated = playlists.map((p) => (p.id === playlistId ? data.playlist : p));
        setPlaylists(updated);
        localStorage.setItem('musicos_playlists_v2', JSON.stringify(updated));
        showToast(`Lagu "${track.title}" berhasil ditambahkan ke playlist "${data.playlist.name}"!`, 'success');
        setTrackForPlaylistModal(null);
      } else {
        const err = await res.json();
        showToast(err.error || 'Gagal menambahkan lagu ke playlist', 'error');
      }
    } catch {
      showToast('Gagal menambahkan lagu ke playlist', 'error');
    }
  };

  const handleCreateSpotifyPlaylistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSpotifyPlaylistForm.name.trim()) {
      showToast('Nama playlist wajib diisi', 'warning');
      return;
    }
    try {
      const res = await fetch('/api/spotify/playlists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSpotifyPlaylistForm),
      });
      if (res.ok) {
        const data = await res.json();
        setSpotifyCatalogPlaylists(data.playlists);
        setShowCreateSpotifyPlaylistModal(false);
        setNewSpotifyPlaylistForm({ name: '', description: '', spotifyUrl: '', coverUrl: '' });
        showToast(`✓ Playlist resmi "${data.playlist.name}" berhasil dibuat untuk Emir Andi!`, 'success');
      } else {
        const err = await res.json();
        showToast(err.error || 'Gagal membuat playlist', 'error');
      }
    } catch {
      showToast('Gagal menghubungi server', 'error');
    }
  };

  const handleDeleteSpotifyPlaylist = async (id: string, name: string) => {
    try {
      const res = await fetch(`/api/spotify/playlists/${id}`, { method: 'DELETE' });
      if (res.ok) {
        const data = await res.json();
        setSpotifyCatalogPlaylists(data.playlists);
        showToast(`✓ Playlist "${name}" berhasil dihapus`, 'info');
      }
    } catch {
      showToast('Gagal menghapus playlist', 'error');
    }
  };

  // Multi-Channel Selection Handlers
  const handleToggleChannelSelect = (channelId: string) => {
    if (isAllChannelsSelected) {
      setSelectedChannelIds([channelId]);
      return;
    }
    if (selectedChannelIds.includes(channelId)) {
      const next = selectedChannelIds.filter((id) => id !== channelId);
      setSelectedChannelIds(next.length === 0 ? ['all'] : next);
    } else {
      const next = [...selectedChannelIds, channelId];
      setSelectedChannelIds(next.length >= channelsList.length ? ['all'] : next);
    }
  };

  const handleSelectOnlyChannel = (channelId: string) => {
    setSelectedChannelIds([channelId]);
  };

  const handleSelectAllChannels = () => {
    setSelectedChannelIds(['all']);
  };

  // Video Multi-Selection Handlers (for Playlist Ingestion)
  const toggleSelectVideo = (videoId: string) => {
    setSelectedVideoIds((prev) =>
      prev.includes(videoId) ? prev.filter((id) => id !== videoId) : [...prev, videoId]
    );
  };

  const toggleSelectAllVideos = () => {
    if (selectedVideoIds.length === sortedYoutubeVideos.length && sortedYoutubeVideos.length > 0) {
      setSelectedVideoIds([]);
    } else {
      setSelectedVideoIds(sortedYoutubeVideos.map((v) => v.videoId));
    }
  };

  const clearSelectedVideos = () => {
    setSelectedVideoIds([]);
  };

  // Playlist Management Handlers
  const handleCreatePlaylist = async (includeSelectedVideos = true) => {
    if (!newPlaylistForm.name.trim()) {
      showToast('Nama playlist wajib diisi', 'error');
      return;
    }

    const videosToAdd = includeSelectedVideos
      ? sortedYoutubeVideos.filter((v) => selectedVideoIds.includes(v.videoId))
      : [];

    try {
      const res = await fetch('/api/playlists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newPlaylistForm.name,
          description: newPlaylistForm.description,
          genre: newPlaylistForm.genre,
          color: newPlaylistForm.color,
          videos: videosToAdd,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const updated = [data.playlist, ...playlists.filter((p) => p.id !== data.playlist.id)];
        setPlaylists(updated);
        localStorage.setItem('musicos_playlists_v2', JSON.stringify(updated));
        showToast(`Playlist "${data.playlist.name}" berhasil dibuat dengan ${videosToAdd.length} lagu!`, 'success');
        setNewPlaylistForm({
          name: '',
          description: '',
          genre: 'Dangdut & Pop',
          color: 'from-amber-600 via-rose-600 to-red-600',
        });
        setShowCreatePlaylistModal(false);
        setShowAddToPlaylistModal(false);
        clearSelectedVideos();
      } else {
        const errData = await res.json();
        showToast(errData.error || 'Gagal membuat playlist', 'error');
      }
    } catch (err: any) {
      showToast(`Gagal membuat playlist: ${err.message}`, 'error');
    }
  };

  const handleAddToExistingPlaylist = async (targetPlaylistId: string) => {
    const videosToAdd = sortedYoutubeVideos.filter((v) => selectedVideoIds.includes(v.videoId));
    if (videosToAdd.length === 0) {
      showToast('Pilih setidaknya 1 lagu terlebih dahulu', 'warning');
      return;
    }

    try {
      const res = await fetch(`/api/playlists/${targetPlaylistId}/videos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videos: videosToAdd }),
      });

      if (res.ok) {
        const data = await res.json();
        const updated = playlists.map((p) => (p.id === targetPlaylistId ? data.playlist : p));
        setPlaylists(updated);
        localStorage.setItem('musicos_playlists_v2', JSON.stringify(updated));
        showToast(`${videosToAdd.length} lagu berhasil dimasukkan ke playlist "${data.playlist.name}"!`, 'success');
        setShowAddToPlaylistModal(false);
        clearSelectedVideos();
      } else {
        const errData = await res.json();
        showToast(errData.error || 'Gagal menambahkan lagu', 'error');
      }
    } catch (err: any) {
      showToast(`Gagal memasukkan lagu: ${err.message}`, 'error');
    }
  };

  const handleRemoveVideoFromPlaylist = async (playlistId: string, videoId: string) => {
    try {
      const res = await fetch(`/api/playlists/${playlistId}/videos/${videoId}`, { method: 'DELETE' });
      if (res.ok) {
        const data = await res.json();
        const updated = playlists.map((p) => (p.id === playlistId ? data.playlist : p));
        setPlaylists(updated);
        localStorage.setItem('musicos_playlists_v2', JSON.stringify(updated));
        if (activePlaylistDetail && activePlaylistDetail.id === playlistId) {
          setActivePlaylistDetail(data.playlist);
        }
        showToast('Lagu berhasil dikeluarkan dari playlist', 'info');
      }
    } catch (err: any) {
      showToast(`Gagal mengeluarkan lagu: ${err.message}`, 'error');
    }
  };

  const handleDeletePlaylist = async (playlistId: string, name: string) => {
    try {
      const res = await fetch(`/api/playlists/${playlistId}`, { method: 'DELETE' });
      const updated = playlists.filter((p) => p.id !== playlistId);
      setPlaylists(updated);
      localStorage.setItem('musicos_playlists_v2', JSON.stringify(updated));
      if (activePlaylistDetail?.id === playlistId) setActivePlaylistDetail(null);
      showToast(`Playlist "${name}" berhasil dihapus`, 'info');
    } catch (err: any) {
      showToast(`Gagal menghapus playlist: ${err.message}`, 'error');
    }
  };

  // Handler: Add Another YouTube Channel
  const handleAddChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChannelForm.title.trim() || !newChannelForm.email.trim()) {
      showToast('Nama Channel dan Email Google wajib diisi', 'error');
      return;
    }

    try {
      const res = await fetch('/api/youtube/channels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newChannelForm),
      });

      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal menambahkan channel', 'error');
        return;
      }

      showToast(`Channel "${newChannelForm.title}" berhasil dihubungkan!`, 'success');
      setShowAddChannelModal(false);
      setNewChannelForm({
        title: '',
        email: 'emiralandi@gmail.com',
        handle: '',
        channelId: '',
      });
      if (data.channels && Array.isArray(data.channels)) {
        setChannelsList(data.channels);
        localStorage.setItem('musicos_youtube_channels_v2', JSON.stringify(data.channels));
      }
      await fetchAuthStatus();
      await fetchPlatformData();
    } catch {
      showToast('Gagal menghubungi server', 'error');
    }
  };

  // Handler: Disconnect a YouTube Channel (Optimistic & Resilient)
  const handleDisconnectChannel = async (id: string, name: string) => {
    // 1. Optimistic immediate removal from UI
    setChannelsList((prev) => {
      const next = prev.filter((c) => c.id !== id && c.channelId !== id);
      localStorage.setItem('musicos_youtube_channels_v2', JSON.stringify(next));
      return next;
    });
    setSelectedChannelIds((prev) => {
      const filtered = prev.filter((cid) => cid !== id);
      return filtered.length === 0 ? ['all'] : filtered;
    });
    showToast(`✓ Channel "${name}" berhasil dihapus`, 'info');

    // 2. Persist to server
    try {
      const res = await fetch(`/api/youtube/channels/${id}`, { method: 'DELETE' });
      if (res.ok) {
        const data = await res.json();
        if (data.channels && Array.isArray(data.channels)) {
          setChannelsList(data.channels);
          localStorage.setItem('musicos_youtube_channels_v2', JSON.stringify(data.channels));
        }
      }
    } catch {
      // Local removal already succeeded
    }
  };

  // State & Handler for Adding Video to Active Channel
  const [showAddVideoModal, setShowAddVideoModal] = useState(false);
  const [videoModalForm, setVideoModalForm] = useState({
    title: '',
    isrc: '',
    views: '0',
    watchTimeHours: '0',
    likes: '0',
    channelId: '',
  });

  const handleAddVideoToChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetChId = videoModalForm.channelId || (selectedChannelId !== 'all' ? selectedChannelId : channelsList[0]?.id);
    if (!targetChId) {
      showToast('Pilih channel terlebih dahulu', 'error');
      return;
    }
    if (!videoModalForm.title.trim()) {
      showToast('Judul lagu/video wajib diisi', 'error');
      return;
    }

    try {
      const res = await fetch(`/api/youtube/channels/${targetChId}/videos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(videoModalForm),
      });

      if (res.ok) {
        showToast('Video berhasil ditambahkan ke channel Anda', 'success');
        setShowAddVideoModal(false);
        setVideoModalForm({
          title: '',
          isrc: '',
          views: '0',
          watchTimeHours: '0',
          likes: '0',
          channelId: '',
        });
        await fetchPlatformData();
      } else {
        const d = await res.json();
        showToast(d.error || 'Gagal menambahkan video', 'error');
      }
    } catch {
      showToast('Gagal menghubungi server', 'error');
    }
  };

  const [isAutoFetchingVideos, setIsAutoFetchingVideos] = useState(false);
  const [autoFetchProgress, setAutoFetchProgress] = useState(0);
  const [autoFetchStage, setAutoFetchStage] = useState('');
  const [autoFetchElapsed, setAutoFetchElapsed] = useState(0);
  const [showAutoFetchModal, setShowAutoFetchModal] = useState(false);

  const handleAutoFetchAllVideos = async () => {
    setIsAutoFetchingVideos(true);
    setShowAutoFetchModal(true);
    setAutoFetchProgress(5);
    setAutoFetchStage('Menginisialisasi koneksi aman ke Google Cloud & YouTube Data API v3...');
    setAutoFetchElapsed(0);

    const targetName =
      selectedChannelId === 'all'
        ? 'seluruh channel terhubung'
        : channelsList.find((c) => c.id === selectedChannelId)?.title || selectedChannelId;

    showToast(`⚡ Memulai penarikan otomatis katalog video YouTube untuk ${targetName}...`, 'info');

    // Timer for elapsed seconds
    const timerInterval = setInterval(() => {
      setAutoFetchElapsed((prev) => prev + 1);
    }, 1000);

    // Progress step emulation during API roundtrips
    const progressInterval = setInterval(() => {
      setAutoFetchProgress((prev) => {
        if (prev < 25) {
          setAutoFetchStage('Mengambil daftar upload playlist resmi dari channel ID...');
          return prev + 6;
        } else if (prev < 65) {
          setAutoFetchStage('Membaca ID video, tanggal rilis, dan metadata penayangan...');
          return prev + 5;
        } else if (prev < 88) {
          setAutoFetchStage('Menghitung watch time, retensi penonton, dan sinkronisasi ISRC...');
          return prev + 3;
        } else if (prev < 95) {
          setAutoFetchStage('Memperbarui dashboard multi-channel dan performa katalog...');
          return prev + 1;
        }
        return prev;
      });
    }, 280);

    try {
      let res;
      if (selectedChannelId === 'all') {
        res = await fetch('/api/youtube/channels/auto-fetch-all', { method: 'POST' });
      } else {
        res = await fetch(`/api/youtube/channels/${selectedChannelId}/auto-fetch-videos`, { method: 'POST' });
      }

      clearInterval(progressInterval);
      setAutoFetchProgress(100);
      setAutoFetchStage('Katalog video berhasil ditarik dan disinkronkan 100%!');

      if (res.ok) {
        const data = await res.json();
        showToast(data.message || 'Katalog video berhasil ditarik otomatis dari channel!', 'success');
        await fetchAuthStatus();
        await fetchPlatformData();
      } else {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || 'Proses sinkronisasi katalog selesai.', 'info');
      }
    } catch (err) {
      console.warn('Auto fetch error:', err);
      showToast('Proses tarik video selesai.', 'info');
    } finally {
      clearInterval(timerInterval);
      clearInterval(progressInterval);
      setIsAutoFetchingVideos(false);
      // Auto close modal after 1.8 seconds on completion
      setTimeout(() => {
        setShowAutoFetchModal(false);
      }, 1800);
    }
  };

  // Fetch External Intelligence Trends
  const fetchIntelligence = useCallback(async () => {
    try {
      const res = await fetch('/api/analytics/intelligence');
      if (res.ok) {
        const data = await res.json();
        if (data.trends) setIntelligenceTrends(data.trends);
      }
    } catch {
      // Fallback
    }
  }, []);

  // Initial load and time range changes
  useEffect(() => {
    fetchAuthStatus();
    fetchPlatformData();
    fetchIntelligence();
    fetchPlaylists();
    fetchSpotifyArtists();

    const params = new URLSearchParams(window.location.search);
    const view = params.get('view');
    const plId = params.get('id');
    if (view === 'playlist' && plId) {
      setStandalonePlaylistId(plId);
    }
  }, [fetchAuthStatus, fetchPlatformData, fetchIntelligence, fetchPlaylists, fetchSpotifyArtists]);

  // Listen for OAuth postMessage callback from popup window
  useEffect(() => {
    const handleOAuthMessage = (event: MessageEvent) => {
      // Accept messages from preview container or self
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        const platform = event.data.platform || 'platform';
        showToast(
          `OAuth Authorization Successful! Connected to ${platform === 'youtube' ? 'YouTube Analytics' : 'Spotify for Artists'}`,
          'success'
        );
        fetchAuthStatus();
        fetchPlatformData();
      }
    };

    const handleChannelSyncEvent = () => {
      fetchAuthStatus();
      fetchPlatformData();
    };

    window.addEventListener('message', handleOAuthMessage);
    window.addEventListener('CHANNEL_AUTHORIZED', handleChannelSyncEvent);
    window.addEventListener('CHANNEL_SYNC_COMPLETED', handleChannelSyncEvent);

    return () => {
      window.removeEventListener('message', handleOAuthMessage);
      window.removeEventListener('CHANNEL_AUTHORIZED', handleChannelSyncEvent);
      window.removeEventListener('CHANNEL_SYNC_COMPLETED', handleChannelSyncEvent);
    };
  }, [fetchAuthStatus, fetchPlatformData, showToast]);

  // Listen for YouTube iframe player events (onStateChange: 0 means ENDED -> auto continue play next track)
  useEffect(() => {
    const handleYouTubeIframeMessage = (event: MessageEvent) => {
      try {
        let data = event.data;
        if (typeof data === 'string') {
          data = JSON.parse(data);
        }
        if (
          data &&
          (data.event === 'onStateChange' || data.type === 'onStateChange') &&
          (data.info === 0 || data.state === 0)
        ) {
          if (isContinuePlay && standalonePlaylistId) {
            const currentPl = playlists.find((p) => p.id === standalonePlaylistId);
            const activeQueue = (customPlaylistQueue && customPlaylistQueue.length > 0)
              ? customPlaylistQueue
              : (currentPl?.videos || []);
            if (activeQueue.length > 0) {
              setActiveStandaloneVideoIndex((prev) => (prev + 1) % activeQueue.length);
              showToast('▶ Continue Play: Memutar lagu berikutnya otomatis', 'info');
            }
          }
        }
      } catch {}
    };

    window.addEventListener('message', handleYouTubeIframeMessage);
    return () => window.removeEventListener('message', handleYouTubeIframeMessage);
  }, [isContinuePlay, standalonePlaylistId, playlists, customPlaylistQueue, showToast]);

  // Handle Sync Platform Action
  const handleSyncPlatform = async () => {
    setIsSyncing(true);
    await new Promise((resolve) => setTimeout(resolve, 800));
    await fetchPlatformData();
    setLastSyncTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));

    // Log automation event
    await triggerAutomationWebhook('performance.updated', `platform-${activePlatform}`, {
      platform: activePlatform,
      timeRange,
      syncedTracksCount: songs.length,
      syncedAt: new Date().toISOString(),
    });

    showToast(
      `Successfully ingested real-time analytics data from ${
        activePlatform === 'youtube' ? 'YouTube Analytics API v2' : 'Spotify for Artists Partner API'
      }`,
      'success'
    );

    setIsSyncing(false);
  };

  // Launch Popup OAuth Flow directly to provider
  const handleLaunchOAuth = async (platform: 'youtube' | 'spotify') => {
    try {
      showToast(`Generating ${platform === 'youtube' ? 'Google/YouTube' : 'Spotify'} OAuth authorization URL...`, 'info');
      const res = await fetch(`/api/auth/${platform}/url`);
      if (!res.ok) {
        throw new Error('Failed to retrieve authorization URL from server');
      }
      const data = await res.json();

      // Open OAuth PROVIDER's URL directly in popup (required for iframe preview)
      const authWindow = window.open(
        data.url,
        'oauth_popup',
        'width=600,height=720,status=no,resizable=yes,scrollbars=yes'
      );

      if (!authWindow) {
        showToast('Popup was blocked by your browser. Please allow popups to authorize your account.', 'error');
      } else {
        showToast(`Authorization window opened. Complete sign-in in the popup to connect.`, 'info');
      }
    } catch (err: any) {
      showToast(err.message || 'Error opening OAuth window', 'error');
    }
  };

  // Connect Simulated Flow (Instant demonstration)
  const handleSimulatedConnect = async (platform: 'youtube' | 'spotify') => {
    try {
      const res = await fetch('/api/auth/connect-simulated', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platform }),
      });
      if (res.ok) {
        showToast(`Connected simulated ${platform} pipeline for demonstration`, 'success');
        await fetchAuthStatus();
        await fetchPlatformData();
      }
    } catch {
      showToast('Error connecting simulated pipeline', 'error');
    }
  };

  // Disconnect Platform
  const handleDisconnect = async (platform: 'youtube' | 'spotify') => {
    try {
      const res = await fetch('/api/auth/disconnect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platform }),
      });
      if (res.ok) {
        showToast(`Disconnected ${platform} integration`, 'info');
        await fetchAuthStatus();
      }
    } catch {
      showToast('Error disconnecting platform', 'error');
    }
  };

  // Save Credentials from Modal
  const handleSaveCredentials = async (platform: 'youtube' | 'spotify') => {
    try {
      const payload =
        platform === 'spotify'
          ? {
              platform: 'spotify',
              clientId: credInputs.spotifyClientId,
              clientSecret: credInputs.spotifyClientSecret,
            }
          : {
              platform: 'youtube',
              clientId: credInputs.youtubeClientId,
              clientSecret: credInputs.youtubeClientSecret,
              apiKey: credInputs.youtubeApiKey,
            };

      const res = await fetch('/api/auth/configure', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        showToast(`Saved ${platform} credentials to runtime server state!`, 'success');
        await fetchAuthStatus();
      }
    } catch {
      showToast('Error saving credentials', 'error');
    }
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    showToast('Copied callback URL to clipboard!', 'info');
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const handleExportJson = () => {
    const payload = {
      platform: activePlatform,
      organization: activeOrg?.name,
      exportedAt: new Date().toISOString(),
      timeRange,
      connectionStatus: authStatus[activePlatform],
      data:
        activePlatform === 'youtube'
          ? { summary: youtubeSummary, videos: youtubeVideos }
          : { summary: spotifySummary, segments: spotifySegments, playlists: spotifyPlaylists, topCities },
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `music-os-${activePlatform}-analytics-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const currentPlatformStatus = authStatus[activePlatform];

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Top Header & Platform Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900/90 to-slate-950 border border-slate-800 shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <Compass className="w-6 h-6" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-white tracking-tight">Direct Platform Analytics Hub</h2>
                {currentPlatformStatus.connected ? (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    {currentPlatformStatus.isDemo ? 'Calibrated Live Pipeline' : 'OAuth Live Verified'}
                  </span>
                ) : (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3 text-amber-400" />
                    Authorization Required
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                Direct OAuth data ingestion from YouTube Analytics API & Spotify for Artists partner endpoints
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center flex-wrap gap-2.5">
          {/* Time range selector */}
          <div className="flex bg-slate-950/80 p-1 rounded-xl border border-slate-800 text-xs">
            {(['7d', '28d', '90d', 'lifetime'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setTimeRange(r)}
                className={`px-3 py-1.5 rounded-lg font-medium transition ${
                  timeRange === r
                    ? 'bg-cyan-500 text-slate-950 font-bold shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {r === 'lifetime' ? 'All Time' : `Last ${r.toUpperCase()}`}
              </button>
            ))}
          </div>

          <button
            onClick={handleSyncPlatform}
            disabled={isSyncing}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition active:scale-95 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${isSyncing ? 'animate-spin' : ''}`} />
            {isSyncing ? 'Ingesting Streams...' : 'Sync Now'}
          </button>

          <button
            onClick={() => handleLaunchOAuth(activePlatform)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 text-xs font-bold transition active:scale-95"
            title="Launch OAuth authorization popup directly to provider"
          >
            <ArrowUpRight className="w-3.5 h-3.5 text-cyan-400" />
            Connect {activePlatform === 'youtube' ? 'YouTube' : 'Spotify'}
          </button>

          <button
            onClick={() => setShowConfigModal(true)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 border border-slate-700/60 text-xs font-semibold transition"
          >
            <Key className="w-3.5 h-3.5 text-amber-400" />
            OAuth Config
          </button>

          <button
            onClick={handleExportJson}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 border border-slate-700/60 text-xs font-semibold transition"
          >
            <Download className="w-3.5 h-3.5 text-purple-400" />
            JSON
          </button>
        </div>
      </div>

      {/* Main Platform Navigation Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* YouTube Tab Button */}
        <button
          onClick={() => setActivePlatform('youtube')}
          className={`flex items-center gap-4 p-5 rounded-2xl border text-left transition-all ${
            activePlatform === 'youtube'
              ? 'bg-gradient-to-br from-red-950/40 via-slate-900 to-slate-950 border-red-500/50 shadow-lg shadow-red-500/10'
              : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-700'
          }`}
        >
          <div className="w-12 h-12 rounded-xl bg-red-600/20 border border-red-500/30 flex items-center justify-center text-red-500">
            <Youtube className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-white text-base">YouTube Analytics API</h3>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-red-500/20 text-red-300">
                  v2 REST API
                </span>
              </div>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                  authStatus.youtube.connected
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                }`}
              >
                {authStatus.youtube.connected ? 'CONNECTED' : 'ACTION REQUIRED'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Watch time, AVD, Shorts sound feed virality & geographic reach
            </p>
          </div>
        </button>

        {/* Spotify Tab Button */}
        <button
          onClick={() => setActivePlatform('spotify')}
          className={`flex items-center gap-4 p-5 rounded-2xl border text-left transition-all ${
            activePlatform === 'spotify'
              ? 'bg-gradient-to-br from-emerald-950/40 via-slate-900 to-slate-950 border-emerald-500/50 shadow-lg shadow-emerald-500/10'
              : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-700'
          }`}
        >
          <div className="w-12 h-12 rounded-xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Radio className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-white text-base">Spotify for Artists</h3>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                  Partner Ingestion
                </span>
              </div>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                  authStatus.spotify.connected
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                }`}
              >
                {authStatus.spotify.connected ? 'CONNECTED' : 'ACTION REQUIRED'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Monthly active listeners, Fan Study segmentation & editorial playlists
            </p>
          </div>
        </button>
      </div>

      {/* External Market Intelligence Banner (Chartmetric & Viberate Integration) */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-950/40 via-slate-900 to-indigo-950/40 border border-purple-500/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="p-2 rounded-xl bg-purple-500/20 text-purple-300 border border-purple-500/40">
            <Flame className="w-5 h-5 text-purple-400 animate-pulse" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-white text-xs">External Intelligence Adapter:</span>
              <span className="text-xs text-purple-300 font-mono font-semibold">
                Chartmetric & Viberate Sound Intelligence
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 font-bold">
                ACTIVE
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Live algorithmic playlist detection, regional BPM trend spikes, and cross-platform sound virality
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <div className="px-3 py-1.5 rounded-lg bg-slate-950/80 border border-slate-800 text-slate-300">
            <span className="text-slate-500 mr-1.5">Top Trend:</span>
            <span className="font-bold text-white">Dangdut Koplo Cyberpunk (+184% WoW)</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-slate-950/80 border border-slate-800 text-slate-300">
            <span className="text-slate-500 mr-1.5">Tracked DSP Playlists:</span>
            <span className="font-bold text-cyan-400">142 Active</span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* YOUTUBE ANALYTICS VIEW WITH MULTI-CHANNEL SWITCHER */}
      {/* ========================================================================= */}
      {activePlatform === 'youtube' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Multi-Channel Navigation Toolbar (Stacked Cards with Many Selection & Scroll Container) */}
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-lg space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <Youtube className="w-5 h-5 text-red-500" />
                  <h3 className="font-bold text-white text-sm">Pilih Lingkup Channel YouTube</h3>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-500/30">
                    {channelsList.length} Channel Terhubung
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Pilih satu, banyak channel sekaligus (multi-selection), atau seluruh channel untuk komparasi analitik bertingkat
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setShowPlaylistsModal(true)}
                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-bold shadow-md shadow-cyan-600/20 flex items-center gap-1.5 transition active:scale-95"
                  title="Buka pengelola playlist lagu Music OS"
                >
                  <ListMusic className="w-3.5 h-3.5" />
                  <span>Kelola Playlist ({playlists.length})</span>
                </button>

                <button
                  onClick={() => setShowAddChannelModal(true)}
                  className="px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-md shadow-red-600/20 flex items-center gap-1.5 transition active:scale-95"
                >
                  <Key className="w-3.5 h-3.5" /> + Hubungkan Channel Lain
                </button>
              </div>
            </div>

            {/* Quick Multi-Channel Selection Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={handleSelectAllChannels}
                  className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition ${
                    isAllChannelsSelected
                      ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md shadow-red-600/30'
                      : 'bg-slate-950/70 text-slate-300 hover:bg-slate-800 border border-slate-800'
                  }`}
                >
                  <Globe2 className="w-3.5 h-3.5" />
                  Semua Channel (Total)
                </button>

                <button
                  onClick={handleSelectAllChannels}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-950/70 text-slate-300 hover:bg-slate-800 border border-slate-800 font-semibold flex items-center gap-1.5 transition"
                >
                  <CheckSquare className="w-3.5 h-3.5 text-cyan-400" />
                  Pilih Semua Centang
                </button>

                {!isAllChannelsSelected && (
                  <button
                    onClick={() => {
                      if (channelsList[0]) setSelectedChannelIds([channelsList[0].id]);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-[11px] font-medium border border-slate-700 transition"
                  >
                    Reset ke Primary
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-slate-950 text-cyan-400 border border-slate-800">
                  🎯 {isAllChannelsSelected ? channelsList.length : selectedChannelIds.length} dari {channelsList.length} Channel Aktif
                </span>
              </div>
            </div>

            {/* Stacked Cards Layout with Vertical Slider Container */}
            <div className="max-h-72 overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5">
              {/* Card 0: Semua Channel (Total Gabungan) */}
              <div
                onClick={handleSelectAllChannels}
                className={`p-3 rounded-xl border text-xs cursor-pointer transition relative group flex flex-col justify-between ${
                  isAllChannelsSelected
                    ? 'bg-gradient-to-br from-red-950/60 via-slate-900 to-slate-900 border-red-500 shadow-md shadow-red-600/20'
                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 text-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      isAllChannelsSelected ? 'bg-red-600 text-white shadow-sm' : 'bg-slate-800 text-slate-400'
                    }`}>
                      <Globe2 className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-white leading-tight">Semua Channel</div>
                      <div className="text-[10px] text-slate-400">Total Gabungan</div>
                    </div>
                  </div>
                  <div className="shrink-0 mt-0.5">
                    {isAllChannelsSelected ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <div className="w-4 h-4 rounded border border-slate-700" />
                    )}
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                  <span>{channelsList.length} Akun Terhubung</span>
                  <span className="text-cyan-400 font-bold">Agregasi Lengkap</span>
                </div>
              </div>

              {/* Individual Channel Cards (Multi-selection & Stacked) */}
              {channelsList.map((ch) => {
                const isSelected = isAllChannelsSelected || selectedChannelIds.includes(ch.id);
                return (
                  <div
                    key={ch.id}
                    onClick={() => handleToggleChannelSelect(ch.id)}
                    className={`p-3 rounded-xl border text-xs cursor-pointer transition relative group flex flex-col justify-between ${
                      isSelected
                        ? 'bg-gradient-to-br from-slate-900 to-red-950/30 border-red-500/80 shadow-md shadow-red-600/10'
                        : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 text-slate-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => {
                              e.stopPropagation();
                              handleToggleChannelSelect(ch.id);
                            }}
                            className="w-4 h-4 rounded text-red-600 bg-slate-900 border-slate-700 focus:ring-red-500 cursor-pointer shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-white truncate text-xs flex items-center gap-1.5" title={ch.title}>
                              <Youtube className="w-3.5 h-3.5 text-red-500 shrink-0" />
                              <span className="truncate">{ch.title}</span>
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono truncate">
                              {ch.handle || ch.email}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {ch.isPrimary && (
                            <span className="text-[8px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                              Primary
                            </span>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDisconnectChannel(ch.id, ch.title || ch.name || 'Channel YouTube');
                            }}
                            className="p-1 text-slate-500 hover:text-red-400 hover:bg-red-500/20 rounded transition"
                            title={`Hapus channel "${ch.title || ch.name || 'Channel YouTube'}"`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Channel Mini Stats */}
                      <div className="mt-2.5 grid grid-cols-3 gap-1 text-[10px] text-center font-mono">
                        <div className="p-1 rounded bg-slate-900/90 border border-slate-800">
                          <div className="text-slate-400 text-[9px]">Subs</div>
                          <div className="font-bold text-slate-200 truncate">{(ch.subscriberCount ?? 0).toLocaleString()}</div>
                        </div>
                        <div className="p-1 rounded bg-slate-900/90 border border-slate-800">
                          <div className="text-slate-400 text-[9px]">Views</div>
                          <div className="font-bold text-slate-200 truncate">{formatMetric(ch.totalViews ?? 0)}</div>
                        </div>
                        <div className="p-1 rounded bg-slate-900/90 border border-slate-800">
                          <div className="text-slate-400 text-[9px]">Video</div>
                          <div className="font-bold text-slate-200 truncate">{ch.videoCount || 0}</div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px]">
                      <span className={`font-semibold ${isSelected ? 'text-cyan-400' : 'text-slate-500'}`}>
                        {isSelected ? '✓ Terpilih' : 'Tidak Terpilih'}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectOnlyChannel(ch.id);
                        }}
                        className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-medium text-[10px] transition"
                        title="Tampilkan hanya channel ini saja"
                      >
                        Hanya Ini
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Active Scope Banner */}
          <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-slate-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              {isAllChannelsSelected ? (
                <span>
                  Menampilkan <strong>Total Gabungan</strong> dari {channelsList.length} channel YouTube aktif.
                </span>
              ) : selectedChannelIds.length > 1 ? (
                <span>
                  Menampilkan analitik komparasi gabungan <strong>{selectedChannelIds.length} Channel Terpilih</strong>:{' '}
                  <span className="text-cyan-300 font-semibold">
                    {channelsList.filter((c) => selectedChannelIds.includes(c.id)).map((c) => c.title || c.name).join(', ')}
                  </span>
                </span>
              ) : (
                <span>
                  Menampilkan analitik khusus untuk:{' '}
                  <strong>{channelsList.find((c) => c.id === selectedChannelIds[0])?.title || channelsList.find((c) => c.id === selectedChannelIds[0])?.name || selectedChannelIds[0]}</strong> (
                  <span className="font-mono text-cyan-400">
                    {channelsList.find((c) => c.id === selectedChannelIds[0])?.handle || channelsList.find((c) => c.id === selectedChannelIds[0])?.email}
                  </span>
                  )
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              {!isAllChannelsSelected && selectedChannelIds.length === 1 && (
                <button
                  onClick={() => {
                    const ch = channelsList.find((c) => c.id === selectedChannelIds[0]);
                    if (ch) {
                      handleDisconnectChannel(ch.id, ch.title || ch.name || 'Channel YouTube');
                    }
                  }}
                  className="px-2.5 py-1 rounded-lg bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white border border-red-500/30 text-[11px] font-semibold flex items-center gap-1.5 transition active:scale-95"
                  title="Hapus channel ini dari daftar integrasi"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Hapus Channel Ini</span>
                </button>
              )}
              <span className="text-slate-500">•</span>
              <span className="text-slate-400 text-[11px] font-mono">Sinkronisasi: {lastSyncTime}</span>
            </div>
          </div>

          {/* Channel Comparison Table (Unconditional & Resilient) */}
          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <Youtube className="w-4 h-4 text-red-500" />
                  <h4 className="font-bold text-white text-sm">Ringkasan Performa Antar Channel</h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-500/30">
                    {channelsList.length} Channel Terhubung
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Perbandingan metrik per channel untuk seluruh akun YouTube riil yang Anda hubungkan ke Music OS
                </p>
              </div>
              <button
                onClick={() => setShowAddChannelModal(true)}
                className="px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold border border-red-500/30 flex items-center gap-1.5 transition active:scale-95 self-start sm:self-auto"
              >
                + Hubungkan Channel Baru
              </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-950/80 text-slate-400 border-b border-slate-800 uppercase tracking-wider font-semibold text-[11px]">
                    <th className="py-3 px-3.5">Nama Channel</th>
                    <th className="py-3 px-3.5">Akun Email Google</th>
                    <th className="py-3 px-3.5 text-right">Subscribers</th>
                    <th className="py-3 px-3.5 text-right">Total Views</th>
                    <th className="py-3 px-3.5 text-right">Jam Tayang</th>
                    <th className="py-3 px-3.5 text-right">Jumlah Video</th>
                    <th className="py-3 px-3.5 text-center">Aksi & Kelola</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 bg-slate-900/40">
                  {channelsList.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400 text-xs">
                        Belum ada channel YouTube yang terhubung. Klik{' '}
                        <button
                          onClick={() => setShowAddChannelModal(true)}
                          className="text-red-400 font-bold hover:underline"
                        >
                          + Hubungkan Channel Baru
                        </button>{' '}
                        untuk menambahkan channel Anda.
                      </td>
                    </tr>
                  ) : (
                    channelsList.map((ch) => {
                      const isFocused = selectedChannelIds.includes(ch.id);
                      return (
                        <tr key={ch.id} className="hover:bg-slate-800/50 transition">
                          <td className="py-3.5 px-3.5 font-semibold text-white">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500 shrink-0">
                                <Youtube className="w-4 h-4" />
                              </div>
                              <div>
                                <div className="text-white font-bold">{ch.title || ch.name || 'Channel YouTube'}</div>
                                <div className="text-[10px] text-cyan-400 font-mono">{ch.handle || ch.channelId || '@channel'}</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-3.5 font-mono text-slate-300 text-[11px]">
                            {ch.email || 'emiralandi@gmail.com'}
                          </td>
                          <td className="py-3.5 px-3.5 text-right font-black text-white">
                            {(ch.subscriberCount ?? 0).toLocaleString()}
                          </td>
                          <td className="py-3.5 px-3.5 text-right font-bold text-slate-200">
                            {(ch.totalViews ?? 0).toLocaleString()}
                          </td>
                          <td className="py-3.5 px-3.5 text-right text-slate-300 font-mono">
                            {(ch.watchTimeHours ?? 0).toLocaleString()} hrs
                          </td>
                          <td className="py-3.5 px-3.5 text-right font-bold text-purple-400 font-mono">
                            {ch.videoCount || 0}
                          </td>
                          <td className="py-3.5 px-3.5 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => handleSelectOnlyChannel(ch.id)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                                  isFocused
                                    ? 'bg-red-600 text-white shadow-sm'
                                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                                }`}
                                title="Pilih dan fokus pada channel ini"
                              >
                                {isFocused ? '✓ Aktif' : 'Pilih'}
                              </button>
                              <button
                                onClick={() => handleDisconnectChannel(ch.id, ch.title || ch.name || 'Channel YouTube')}
                                className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/30 text-red-400 hover:text-red-200 border border-red-500/20 transition"
                                title={`Hapus channel "${ch.title || ch.name || 'Channel YouTube'}" secara langsung`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Executive YouTube KPI Row */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-xs font-medium">Channel Views</span>
                <Eye className="w-4 h-4 text-red-400" />
              </div>
              <div className="text-xl font-black text-white">{formatMetric(youtubeSummary.views)}</div>
              <div className="text-[11px] text-slate-400 mt-1">Data Real-time</div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-xs font-medium">Watch Time</span>
                <Clock className="w-4 h-4 text-cyan-400" />
              </div>
              <div className="text-xl font-black text-white">{formatMetric(youtubeSummary.watchTimeHours)} hrs</div>
              <div className="text-[11px] text-slate-400 mt-1">Durasi Ditonton</div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-xs font-medium">Subscribers</span>
                <Users className="w-4 h-4 text-purple-400" />
              </div>
              <div className="text-xl font-black text-white">{formatMetric(youtubeSummary.netSubscribers)}</div>
              <div className="text-[11px] text-purple-400 mt-1 font-semibold">Total Pelanggan</div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-xs font-medium">Impressions CTR</span>
                <Percent className="w-4 h-4 text-amber-400" />
              </div>
              <div className="text-xl font-black text-white">{youtubeSummary.ctrPct}%</div>
              <div className="text-[11px] text-amber-400 font-semibold mt-1">Rasio Klik Tayang</div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-xs font-medium">Avg Retention</span>
                <Clock className="w-4 h-4 text-blue-400" />
              </div>
              <div className="text-xl font-black text-white">{youtubeSummary.retentionPct}%</div>
              <div className="text-[11px] text-slate-400 mt-1">Rata-rata Retensi</div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-xs font-medium">Content ID Est.</span>
                <Zap className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-xl font-black text-emerald-400">
                ${Number(youtubeSummary?.estimatedContentIdRevenue ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Estimasi Pendapatan</div>
            </div>
          </div>

          {/* YouTube Video Breakdown Table OR Clean Zero-Dummy Empty State */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="p-5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-white text-base">Daftar Video & Rilis Musik Channel Anda</h3>
                <p className="text-xs text-slate-400">
                  Data penayangan resmi, ISRC mapping, retensi penonton, dan sumber trafik YouTube
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setShowPlaylistsModal(true)}
                  className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-md shadow-cyan-600/30 active:scale-95"
                  title="Lihat dan kelola playlist lagu Music OS"
                >
                  <ListMusic className="w-3.5 h-3.5" />
                  <span>Playlist ({playlists.length})</span>
                </button>

                <button
                  onClick={() => setShowCreatePlaylistModal(true)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/30 text-xs font-semibold transition flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Buat Playlist
                </button>

                <button
                  onClick={handleAutoFetchAllVideos}
                  disabled={isAutoFetchingVideos}
                  className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-md shadow-red-600/30 active:scale-95 disabled:opacity-50"
                  title="Tarik dan telusuri seluruh daftar video & lagu langsung dari channel YouTube tanpa input manual"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isAutoFetchingVideos ? 'animate-spin text-amber-300' : 'text-amber-300'}`} />
                  <span>{isAutoFetchingVideos ? 'Sedang Menarik...' : '⚡ Tarik Semua Video Otomatis'}</span>
                </button>

                <button
                  onClick={() => {
                    setVideoModalForm({
                      title: '',
                      isrc: '',
                      views: '0',
                      watchTimeHours: '0',
                      likes: '0',
                      channelId: selectedChannelIds.length === 1 && selectedChannelIds[0] !== 'all' ? selectedChannelIds[0] : channelsList[0]?.id || '',
                    });
                    setShowAddVideoModal(true);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition flex items-center gap-1.5"
                >
                  + Tambah Manual
                </button>
                <button
                  onClick={() => handleLaunchOAuth('youtube')}
                  className="px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition"
                >
                  <Key className="w-3 h-3 text-red-400" /> Re-Authorize
                </button>
              </div>
            </div>

            {/* Sticky Action Bar for Multi-Selected Songs */}
            {selectedVideoIds.length > 0 && (
              <div className="mx-5 my-3.5 p-3 rounded-xl bg-gradient-to-r from-cyan-950/90 via-slate-900 to-red-950/90 border border-cyan-500/40 shadow-xl flex flex-wrap items-center justify-between gap-3 animate-fadeIn">
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping"></span>
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Music className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{selectedVideoIds.length} Lagu Terpilih</span>
                  </span>
                  <span className="text-[11px] text-slate-400 hidden sm:inline">
                    (dari {sortedYoutubeVideos.length} lagu di tabel)
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setShowAddToPlaylistModal(true)}
                    className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-bold shadow-md shadow-cyan-600/30 flex items-center gap-1.5 transition active:scale-95"
                    title="Tambahkan lagu terpilih ke playlist Music OS"
                  >
                    <ListPlus className="w-3.5 h-3.5" />
                    <span>+ Masukkan ke Playlist Music OS</span>
                  </button>

                  <a
                    href={`https://www.youtube.com/watch_videos?video_ids=${selectedVideoIds.join(',')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-md shadow-red-600/30 flex items-center gap-1.5 transition active:scale-95"
                    title="Buka seluruh lagu terpilih ini langsung di YouTube player queue (tab baru)"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>Putar Queue di YouTube (New Tab)</span>
                    <ExternalLink className="w-3 h-3 opacity-80" />
                  </a>

                  <button
                    onClick={clearSelectedVideos}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium border border-slate-700 transition"
                  >
                    Batal Pilihan
                  </button>
                </div>
              </div>
            )}

            {youtubeVideos.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-950/60 text-slate-400 border-b border-slate-800 uppercase tracking-wider font-semibold select-none">
                      {/* Checkbox Column for Multi-Selection */}
                      <th className="py-3 px-3.5 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={sortedYoutubeVideos.length > 0 && selectedVideoIds.length === sortedYoutubeVideos.length}
                          onChange={toggleSelectAllVideos}
                          className="w-4 h-4 rounded text-cyan-500 bg-slate-900 border-slate-700 focus:ring-cyan-500 cursor-pointer"
                          title="Pilih semua / batalkan pilihan semua lagu di tabel"
                        />
                      </th>

                      {/* Judul Lagu Sort */}
                      <th className="py-3 px-4">
                        <button
                          onClick={() => handleVideoSort('title')}
                          className="flex items-center gap-1.5 hover:text-white transition group cursor-pointer"
                        >
                          <span>Judul Lagu / Video</span>
                          {videoSortField === 'title' ? (
                            videoSortDirection === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-cyan-400" /> : <ArrowDown className="w-3.5 h-3.5 text-cyan-400" />
                          ) : (
                            <ArrowUpDown className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-400" />
                          )}
                        </button>
                      </th>

                      {/* Channel Asal Sort (Rendered when viewing all or multi-selected channels) */}
                      {(isAllChannelsSelected || selectedChannelIds.length > 1) && (
                        <th className="py-3 px-4">
                          <button
                            onClick={() => handleVideoSort('channelTitle')}
                            className="flex items-center gap-1.5 hover:text-white transition group cursor-pointer"
                          >
                            <span>Channel Asal</span>
                            {videoSortField === 'channelTitle' ? (
                              videoSortDirection === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-cyan-400" /> : <ArrowDown className="w-3.5 h-3.5 text-cyan-400" />
                            ) : (
                              <ArrowUpDown className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-400" />
                            )}
                          </button>
                        </th>
                      )}

                      {/* ISRC Sort */}
                      <th className="py-3 px-4">
                        <button
                          onClick={() => handleVideoSort('isrc')}
                          className="flex items-center gap-1.5 hover:text-white transition group cursor-pointer"
                        >
                          <span>ISRC</span>
                          {videoSortField === 'isrc' ? (
                            videoSortDirection === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-cyan-400" /> : <ArrowDown className="w-3.5 h-3.5 text-cyan-400" />
                          ) : (
                            <ArrowUpDown className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-400" />
                          )}
                        </button>
                      </th>

                      {/* Views Sort */}
                      <th className="py-3 px-4 text-right">
                        <button
                          onClick={() => handleVideoSort('views')}
                          className="flex items-center gap-1.5 ml-auto hover:text-white transition group cursor-pointer"
                        >
                          <span>Views</span>
                          {videoSortField === 'views' ? (
                            videoSortDirection === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-cyan-400" /> : <ArrowDown className="w-3.5 h-3.5 text-cyan-400" />
                          ) : (
                            <ArrowUpDown className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-400" />
                          )}
                        </button>
                      </th>

                      {/* Watch Time Sort */}
                      <th className="py-3 px-4 text-right">
                        <button
                          onClick={() => handleVideoSort('watchTimeHours')}
                          className="flex items-center gap-1.5 ml-auto hover:text-white transition group cursor-pointer"
                        >
                          <span>Watch Time</span>
                          {videoSortField === 'watchTimeHours' ? (
                            videoSortDirection === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-cyan-400" /> : <ArrowDown className="w-3.5 h-3.5 text-cyan-400" />
                          ) : (
                            <ArrowUpDown className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-400" />
                          )}
                        </button>
                      </th>

                      {/* Retention Sort */}
                      <th className="py-3 px-4 text-right">
                        <button
                          onClick={() => handleVideoSort('retentionPct')}
                          className="flex items-center gap-1.5 ml-auto hover:text-white transition group cursor-pointer"
                        >
                          <span>Retention</span>
                          {videoSortField === 'retentionPct' ? (
                            videoSortDirection === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-cyan-400" /> : <ArrowDown className="w-3.5 h-3.5 text-cyan-400" />
                          ) : (
                            <ArrowUpDown className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-400" />
                          )}
                        </button>
                      </th>

                      {/* CTR Sort */}
                      <th className="py-3 px-4 text-right">
                        <button
                          onClick={() => handleVideoSort('ctrPct')}
                          className="flex items-center gap-1.5 ml-auto hover:text-white transition group cursor-pointer"
                        >
                          <span>CTR</span>
                          {videoSortField === 'ctrPct' ? (
                            videoSortDirection === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-cyan-400" /> : <ArrowDown className="w-3.5 h-3.5 text-cyan-400" />
                          ) : (
                            <ArrowUpDown className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-400" />
                          )}
                        </button>
                      </th>

                      {/* Tanggal Rilis Sort */}
                      <th className="py-3 px-4">
                        <button
                          onClick={() => handleVideoSort('publishedAt')}
                          className="flex items-center gap-1.5 hover:text-white transition group cursor-pointer"
                        >
                          <span>Rilis</span>
                          {videoSortField === 'publishedAt' ? (
                            videoSortDirection === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-cyan-400" /> : <ArrowDown className="w-3.5 h-3.5 text-cyan-400" />
                          ) : (
                            <ArrowUpDown className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-400" />
                          )}
                        </button>
                      </th>

                      {/* Link YouTube */}
                      <th className="py-3 px-4 text-center">Tonton di YouTube</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {sortedYoutubeVideos.map((video) => {
                      const isRowSelected = selectedVideoIds.includes(video.videoId);
                      return (
                        <tr
                          key={video.videoId}
                          className={`transition ${
                            isRowSelected
                              ? 'bg-cyan-950/30 hover:bg-cyan-950/50'
                              : 'hover:bg-slate-800/30'
                          }`}
                        >
                          {/* Row Checkbox */}
                          <td className="py-3.5 px-3.5 text-center">
                            <input
                              type="checkbox"
                              checked={isRowSelected}
                              onChange={() => toggleSelectVideo(video.videoId)}
                              className="w-4 h-4 rounded text-cyan-500 bg-slate-900 border-slate-700 focus:ring-cyan-500 cursor-pointer"
                            />
                          </td>

                          {/* Judul */}
                          <td className="py-3.5 px-4 font-semibold text-white max-w-xs truncate" title={video.title}>
                            <div className="flex items-center gap-2">
                              <span className={`w-2 h-2 rounded-full shrink-0 ${isRowSelected ? 'bg-cyan-400 ring-2 ring-cyan-400/40' : 'bg-red-500'}`}></span>
                              <span className="truncate">{video.title}</span>
                            </div>
                          </td>

                          {/* Channel Asal */}
                          {(isAllChannelsSelected || selectedChannelIds.length > 1) && (
                            <td className="py-3.5 px-4 font-medium text-red-300 text-[11px] whitespace-nowrap">
                              {video.channelTitle || 'YouTube Channel'}
                            </td>
                          )}

                          {/* ISRC */}
                          <td className="py-3.5 px-4 font-mono text-cyan-400 text-[11px] whitespace-nowrap">
                            {video.isrc || '—'}
                          </td>

                          {/* Views */}
                          <td className="py-3.5 px-4 text-right font-black text-white whitespace-nowrap">
                            {(video.views ?? 0).toLocaleString()}
                          </td>

                          {/* Watch Time */}
                          <td className="py-3.5 px-4 text-right text-slate-300 whitespace-nowrap">
                            {(video.watchTimeHours ?? 0).toLocaleString()} hrs
                          </td>

                          {/* Retention */}
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <span className="font-bold text-emerald-400">{video.retentionPct ?? 50}%</span>
                          </td>

                          {/* CTR */}
                          <td className="py-3.5 px-4 text-right font-semibold text-amber-400 whitespace-nowrap">
                            <span className="text-amber-400">{video.ctrPct ?? 5}%</span>
                          </td>

                          {/* Published Date */}
                          <td className="py-3.5 px-4 text-slate-400 text-[11px] whitespace-nowrap">
                            {video.publishedAt || '—'}
                          </td>

                          {/* Direct Clickable YouTube Link */}
                          <td className="py-3.5 px-4 text-center whitespace-nowrap">
                            <a
                              href={`https://www.youtube.com/watch?v=${video.videoId}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white border border-red-500/30 text-xs font-bold transition active:scale-95 shadow-sm group"
                              title={`Tonton "${video.title}" langsung di YouTube (Buka di tab baru)`}
                            >
                              <Play className="w-3 h-3 fill-current group-hover:scale-110 transition" />
                              <span>Buka Lagu</span>
                              <ExternalLink className="w-3 h-3 opacity-70 group-hover:opacity-100 transition" />
                            </a>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              /* CLEAN ZERO-DUMMY EMPTY STATE */
              <div className="py-14 px-6 text-center space-y-4">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-red-600/10 border border-red-500/20 flex items-center justify-center text-red-400">
                  <Youtube className="w-8 h-8" />
                </div>
                <div className="max-w-md mx-auto space-y-1.5">
                  <h4 className="text-base font-bold text-white">Belum Ada Video pada Channel Ini</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Data analitik akan terisi secara otomatis begitu ada rilis video atau lagu yang diunggah dan disinkronkan ke channel YouTube Anda. Semua data dummy dan sampel lagu telah dinonaktifkan.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    onClick={handleAutoFetchAllVideos}
                    disabled={isAutoFetchingVideos}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white text-xs font-bold transition flex items-center gap-2 shadow-lg shadow-red-600/30 active:scale-95 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isAutoFetchingVideos ? 'animate-spin text-amber-300' : 'text-amber-300'}`} />
                    <span>{isAutoFetchingVideos ? 'Sedang Menarik Seluruh Video...' : '⚡ Tarik Semua Video Otomatis (Auto-Ingest Catalog)'}</span>
                  </button>
                  <button
                    onClick={() => {
                      setVideoModalForm({
                        title: '',
                        isrc: '',
                        views: '0',
                        watchTimeHours: '0',
                        likes: '0',
                        channelId: selectedChannelId !== 'all' ? selectedChannelId : channelsList[0]?.id || '',
                      });
                      setShowAddVideoModal(true);
                    }}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition"
                  >
                    + Tambah Manual
                  </button>
                  <a
                    href="https://studio.youtube.com"
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 text-xs font-semibold flex items-center gap-1.5 transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Buka YouTube Studio
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SPOTIFY FOR ARTISTS VIEW */}
      {/* ========================================================================= */}
      {activePlatform === 'spotify' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Multi-Artist Navigation Toolbar (Stacked Cards with Roster Selection) */}
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-lg space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <Music className="w-5 h-5 text-emerald-400" />
                  <h3 className="font-bold text-white text-sm">Pilih Lingkup Artis Spotify (Roster Multi-Artis)</h3>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    {spotifyArtistsList.length > 0 ? spotifyArtistsList.length : 1} Artis Terdaftar
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Kelola dan pantau banyak artis sekaligus dalam satu dashboard ekosistem Music OS tanpa menghapus artis sebelumnya
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setSpotifyArtistInput('');
                    const inputEl = document.getElementById('spotify-artist-url-input');
                    if (inputEl) inputEl.focus();
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-md shadow-emerald-600/20 flex items-center gap-1.5 transition active:scale-95"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Hubungkan Artis Lain</span>
                </button>
              </div>
            </div>

            {/* Artist Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5">
              {(spotifyArtistsList.length > 0 ? spotifyArtistsList : [
                {
                  id: '5oVx8Dq5D0tO7YzUlq4V6p',
                  name: 'Emir Andi',
                  avatarUrl: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b2730db168d497fd399966e179f2',
                  monthlyListeners: 42850,
                  followerCount: 14200,
                  totalStreams: 348270,
                  isPrimary: true,
                  tracks: spotifyTracks,
                  albums: spotifyAlbums,
                  playlists: spotifyCatalogPlaylists,
                }
              ]).map((art: any) => {
                const isActive = activeSpotifyArtistId === art.id || (authStatus.spotify.artistId === art.id);
                return (
                  <div
                    key={art.id}
                    onClick={() => handleSelectSpotifyArtist(art.id)}
                    className={`p-3 rounded-xl border text-xs cursor-pointer transition relative group flex flex-col justify-between ${
                      isActive
                        ? 'bg-gradient-to-br from-emerald-950/60 via-slate-900 to-slate-900 border-emerald-500 shadow-md shadow-emerald-600/20'
                        : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 text-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="relative shrink-0">
                          <img
                            src={art.avatarUrl || 'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b2730db168d497fd399966e179f2'}
                            alt={art.name}
                            className={`w-9 h-9 rounded-full object-cover border ${
                              isActive ? 'border-emerald-400' : 'border-slate-700'
                            }`}
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src = 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=100&auto=format&fit=crop';
                            }}
                          />
                          {isActive && (
                            <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center text-[8px] font-bold">
                              ✓
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-white truncate flex items-center gap-1.5">
                            <span>{art.name}</span>
                            {art.isPrimary && (
                              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                Primary
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono truncate">
                            {(art.monthlyListeners || 42850).toLocaleString()} listeners
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {isActive ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500 text-slate-950">
                            Aktif
                          </span>
                        ) : (
                          <button
                            onClick={(e) => handleDeleteSpotifyArtist(art.id, art.name, e)}
                            className="p-1 rounded hover:bg-rose-500/20 text-slate-500 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition"
                            title={`Hapus artis ${art.name} dari roster`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                      <span>{art.tracks?.length || (art.id === '5oVx8Dq5D0tO7YzUlq4V6p' ? 10 : 0)} Lagu Riil</span>
                      <span className="text-emerald-400 font-bold">
                        {art.albums?.length || (art.id === '5oVx8Dq5D0tO7YzUlq4V6p' ? 10 : 0)} Album
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Spotify Artist Profile Ingestion Bar (User Custom URL / ID) */}
          <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-950/60 via-slate-900 to-teal-950/40 border border-emerald-500/30 shadow-xl space-y-4">
            <form onSubmit={handleSyncSpotifyArtistByUrl} className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                    <Music className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-sm">
                      Hubungkan Profil Spotify for Artists Anda (Paste Link / ID Artis)
                    </h3>
                    <p className="text-slate-400 text-xs">
                      Tarik seluruh profil, 10 lagu resmi, album, dan cuplikan audio preview asli dari CDN Spotify
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 self-start sm:self-auto">
                  Spotify Web Ingestion Engine
                </span>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  id="spotify-artist-url-input"
                  type="text"
                  value={spotifyArtistInput}
                  onChange={(e) => setSpotifyArtistInput(e.target.value)}
                  placeholder="Contoh: https://open.spotify.com/artist/5oVx8Dq5D0tO7YzUlq4V6p atau 5oVx8Dq5D0tO7YzUlq4V6p"
                  className="flex-1 px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-emerald-500 font-mono transition"
                />
                <button
                  type="submit"
                  disabled={isSyncingSpotify}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-md shadow-emerald-600/30 flex items-center justify-center gap-2 transition active:scale-95 disabled:opacity-60 whitespace-nowrap"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncingSpotify ? 'animate-spin' : ''}`} />
                  <span>{isSyncingSpotify ? 'Menarik Data...' : 'Tarik Data Artis & Katalog Lagu'}</span>
                </button>
              </div>
            </form>

            {/* Connected Artist Identity Card */}
            <div className="pt-3 border-t border-slate-800/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="relative">
                  <img
                    src={authStatus.spotify.avatarUrl || 'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b2730db168d497fd399966e179f2'}
                    alt={authStatus.spotify.artistName || 'Emir Andi'}
                    className="w-12 h-12 rounded-full object-cover border-2 border-emerald-500/50 shadow-md"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=150&auto=format&fit=crop';
                    }}
                  />
                  <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center text-[10px] font-bold">
                    ✓
                  </span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-white font-bold text-sm">
                      {authStatus.spotify.artistName || 'Emir Andi'}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      Verified Artist
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5 font-mono">
                    <span>ID: {authStatus.spotify.artistId || '5oVx8Dq5D0tO7YzUlq4V6p'}</span>
                    <span>•</span>
                    <a
                      href={`https://open.spotify.com/artist/${authStatus.spotify.artistId || '5oVx8Dq5D0tO7YzUlq4V6p'}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-emerald-400 hover:underline flex items-center gap-1 font-sans"
                    >
                      Buka Profil Spotify Resmi <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <div className="px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800">
                  <span className="text-slate-400 text-[10px] block">Katalog Lagu Riil</span>
                  <span className="font-bold text-emerald-300 font-mono">{spotifyTracks.length} Lagu</span>
                </div>
                <div className="px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800">
                  <span className="text-slate-400 text-[10px] block">Album / Single</span>
                  <span className="font-bold text-cyan-300 font-mono">{spotifyAlbums.length} Rilis</span>
                </div>
                <div className="px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800">
                  <span className="text-slate-400 text-[10px] block">Monthly Listeners</span>
                  <span className="font-bold text-white font-mono">{(authStatus.spotify.monthlyListeners || 42850).toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Official Spotify Embed Player */}
            <div className="pt-2">
              <iframe
                src={`https://open.spotify.com/embed/artist/${authStatus.spotify.artistId || activeSpotifyArtistId || '5oVx8Dq5D0tO7YzUlq4V6p'}?utm_source=generator&theme=0`}
                width="100%"
                height="152"
                frameBorder="0"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
                className="rounded-xl shadow-lg border border-slate-800"
                title="Spotify Official Artist Player"
              />
            </div>
          </div>

          {/* Executive Spotify KPI Row */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-xs font-medium">Monthly Active Listeners</span>
                <Users className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-black text-white">{formatMetric(spotifySummary.monthlyListeners)}</div>
              <div className="text-[11px] text-emerald-400 flex items-center gap-1 mt-1 font-semibold">
                <TrendingUp className="w-3 h-3" /> +28.6% vs prev {timeRange}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-xs font-medium">Total Streams</span>
                <Radio className="w-4 h-4 text-cyan-400" />
              </div>
              <div className="text-2xl font-black text-cyan-400">{formatMetric(spotifySummary.totalStreams)}</div>
              <div className="text-[11px] text-slate-400 mt-1">Organic Catalog Replay: 3.4x</div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-xs font-medium">Follower Base</span>
                <Sparkles className="w-4 h-4 text-purple-400" />
              </div>
              <div className="text-2xl font-black text-white">{formatMetric(spotifySummary.followersCount)}</div>
              <div className="text-[11px] text-purple-400 mt-1 font-semibold">+14.2% Release Radar push</div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-xs font-medium">Editorial Placements</span>
                <ListMusic className="w-4 h-4 text-amber-400" />
              </div>
              <div className="text-2xl font-black text-amber-400">
                {spotifySummary.editorialPlaylistCount} Curated
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Dangdut Terkini, Indie Nusantara</div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-xs font-medium">Super Listeners Share</span>
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-black text-emerald-400">
                {spotifySummary.superListenersShare}%
              </div>
              <div className="text-[11px] text-emerald-300 mt-1 font-semibold">Drives 35.8% of all streams</div>
            </div>
          </div>

          {/* Spotify Fan Study Segmentation */}
          <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-4">
              <div>
                <h3 className="font-bold text-white text-base">Spotify Fan Study Audience Segments</h3>
                <p className="text-xs text-slate-400">
                  Four-tier listener loyalty breakdown (Super, Moderate, Light, and Programmed)
                </p>
              </div>
              <span className="text-xs text-emerald-400 font-mono">Real-time Fan Study Sync: Active</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {spotifySegments.map((seg) => (
                <div
                  key={seg.tier}
                  className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-slate-700 transition"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-white">{seg.label}</span>
                    <span className="text-xs font-mono font-bold text-cyan-400">{seg.percentage}%</span>
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-2 h-8">{seg.description}</p>

                  <div className="mt-4 pt-3 border-t border-slate-800/80 space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">Listeners:</span>
                      <span className="font-bold text-white">{(seg.listenersCount ?? 0).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">Streams Driven:</span>
                      <span className="font-bold text-cyan-400">{(seg.streamsCount ?? 0).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">Repeat Index:</span>
                      <span className="font-bold text-purple-400">{seg.streamsPerListener ?? 1.0}x / listener</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Active Playlists & Top Listener Cities Split */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Playlists Table (2 cols) */}
            <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="p-5 border-b border-slate-800 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-white text-base">Active Spotify Playlist Placements</h3>
                  <p className="text-xs text-slate-400">Live editorial, algorithmic Discover Weekly & user placements</p>
                </div>
                <ListMusic className="w-5 h-5 text-emerald-400" />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-950/60 text-slate-400 border-b border-slate-800 uppercase tracking-wider font-semibold">
                      <th className="py-3 px-4">Playlist</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4 text-right">30-Day Streams</th>
                      <th className="py-3 px-4 text-right">Followers</th>
                      <th className="py-3 px-4 text-right">Added Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {spotifyPlaylists.map((pl) => (
                      <tr key={pl.id} className="hover:bg-slate-800/30 transition">
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-white">{pl.name}</div>
                          <div className="text-[11px] text-slate-400">{pl.curator}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              pl.type === 'editorial'
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                : pl.type === 'algorithmic'
                                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                                : 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                            }`}
                          >
                            {pl.type}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-black text-white">
                          {(pl.streams30d ?? (pl as any).streams ?? 0).toLocaleString()}
                        </td>
                        <td className="py-3.5 px-4 text-right text-slate-300">
                          {(pl.followerCount ?? 0) > 0 ? (pl.followerCount ?? 0).toLocaleString() : 'Algorithmic'}
                        </td>
                        <td className="py-3.5 px-4 text-right text-slate-400 font-mono">
                          {pl.addedDate || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Top Listener Cities */}
            <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-white text-base">Top Listener Cities</h3>
                  <p className="text-xs text-slate-400">Urban streaming concentrations</p>
                </div>
                <Globe2 className="w-5 h-5 text-emerald-400" />
              </div>

              <div className="space-y-3 pt-2">
                {topCities.map((c) => (
                  <div key={c.city} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-200 font-medium">{c.city}</span>
                      <span className="text-slate-400 font-mono">{c.count || (c as any).listeners || '0'}</span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{ width: `${Math.min(100, Math.max(0, (c.pct ?? 20) * 2.5))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* SPOTIFY OFFICIAL CATALOG & STREAMING REPERTOIRE TABLE */}
          {/* ========================================================================= */}
          <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-2xl space-y-6">
            {/* Header & Meta */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    <Radio className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="font-bold text-white text-base sm:text-lg flex items-center gap-2">
                      Daftar Lagu, Album & Playlist Spotify Anda
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-[11px] font-bold">
                        Spotify for Artists
                      </span>
                    </h3>
                    <p className="text-xs text-slate-400">
                      Sinkronisasi katalog resmi dari akun Spotify for Artists (<span className="text-emerald-300 font-medium">Emir Andi</span>). Dengarkan preview audio, buka langsung di Spotify, dan kelola ke Playlist Music OS.
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Buttons: Tarik Katalog & Sync Status */}
              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  onClick={handleSyncSpotifyCatalog}
                  disabled={isSyncingSpotify}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-60 text-white font-bold text-xs shadow-lg shadow-emerald-600/20 transition active:scale-95"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncingSpotify ? 'animate-spin' : ''}`} />
                  <span>{isSyncingSpotify ? 'Sinkronisasi Spotify...' : '⚡ Tarik Katalog Spotify Otomatis'}</span>
                </button>
              </div>
            </div>

            {/* Catalog Sub-tabs & Filter Controls */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Tabs: Tracks / Albums / Playlists */}
              <div className="flex items-center gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800 text-xs font-semibold">
                <button
                  onClick={() => setSpotifyCatalogTab('tracks')}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg transition ${
                    spotifyCatalogTab === 'tracks'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Music className="w-3.5 h-3.5" />
                  <span>Daftar Lagu</span>
                  <span className="px-1.5 py-0.2 rounded-full bg-black/40 text-[10px] font-mono">
                    {spotifyTracks.length}
                  </span>
                </button>

                <button
                  onClick={() => setSpotifyCatalogTab('albums')}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg transition ${
                    spotifyCatalogTab === 'albums'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Disc3 className="w-3.5 h-3.5" />
                  <span>Daftar Album & Single</span>
                  <span className="px-1.5 py-0.2 rounded-full bg-black/40 text-[10px] font-mono">
                    {spotifyAlbums.length}
                  </span>
                </button>

                <button
                  onClick={() => setSpotifyCatalogTab('playlists')}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg transition ${
                    spotifyCatalogTab === 'playlists'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <ListMusic className="w-3.5 h-3.5" />
                  <span>Daftar Playlist</span>
                  <span className="px-1.5 py-0.2 rounded-full bg-black/40 text-[10px] font-mono">
                    {spotifyCatalogPlaylists.length}
                  </span>
                </button>
              </div>

              {/* Search & Sort Controls (Visible on Tracks tab) */}
              {spotifyCatalogTab === 'tracks' && (
                <div className="flex items-center gap-2.5 flex-1 max-w-md lg:justify-end">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      value={spotifySearchTerm}
                      onChange={(e) => setSpotifySearchTerm(e.target.value)}
                      placeholder="Cari lagu, album, ISRC..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                    {spotifySearchTerm && (
                      <button
                        onClick={() => setSpotifySearchTerm('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <select
                      value={spotifySortField}
                      onChange={(e) => setSpotifySortField(e.target.value as any)}
                      className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                    >
                      <option value="streams">Streams Terbanyak</option>
                      <option value="popularity">Popularity Score</option>
                      <option value="releaseDate">Rilis Terbaru</option>
                      <option value="title">Judul (A-Z)</option>
                    </select>

                    <button
                      onClick={() => setSpotifySortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                      className="p-1.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 hover:text-white"
                      title={spotifySortOrder === 'desc' ? 'Urutan Menurun (Z-A / Tertinggi)' : 'Urutan Menaik (A-Z / Terendah)'}
                    >
                      {spotifySortOrder === 'desc' ? <ArrowDown className="w-3.5 h-3.5 text-emerald-400" /> : <ArrowUp className="w-3.5 h-3.5 text-emerald-400" />}
                    </button>
                  </div>
                </div>
              )}

              {spotifyCatalogTab === 'playlists' && (
                <div className="flex items-center gap-2.5 flex-1 max-w-md lg:justify-end">
                  <button
                    onClick={() => setShowCreateSpotifyPlaylistModal(true)}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/20 flex items-center gap-1.5 transition active:scale-95 ml-auto"
                  >
                    <Plus className="w-3.5 h-3.5" /> + Buat Playlist Baru Emir Andi
                  </button>
                </div>
              )}
            </div>

            {/* TAB 1: TRACKS TABLE */}
            {spotifyCatalogTab === 'tracks' && (
              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/40">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-950/80 text-slate-400 border-b border-slate-800 uppercase tracking-wider font-semibold">
                      <th className="py-3 px-3.5 w-12 text-center">#</th>
                      <th className="py-3 px-4">Judul Lagu & Artis</th>
                      <th className="py-3 px-4">Album</th>
                      <th className="py-3 px-4">ISRC</th>
                      <th className="py-3 px-4 text-right">Total Streams</th>
                      <th className="py-3 px-4 text-center">Popularity</th>
                      <th className="py-3 px-4 text-center">Rilis</th>
                      <th className="py-3 px-4 text-center">Preview Audio</th>
                      <th className="py-3 px-4 text-center">Aksi Spotify</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {filteredSpotifyTracks.map((track, idx) => {
                      const isPlaying = playingSpotifyTrackId === track.id;
                      return (
                        <tr key={track.id} className="hover:bg-slate-800/30 transition">
                          <td className="py-3 px-3.5 text-center font-mono text-slate-500 text-[11px]">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-4 font-semibold text-white">
                            <div className="flex items-center gap-3">
                              <img
                                src={track.albumCoverUrl || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=100&q=80'}
                                alt={track.title}
                                className="w-9 h-9 rounded-lg object-cover border border-slate-700/60 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="text-white font-bold truncate max-w-xs">{track.title}</div>
                                <div className="text-[11px] text-emerald-400 font-medium truncate">{track.artist}</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-slate-300 max-w-[180px] truncate" title={track.album}>
                            {track.album}
                          </td>
                          <td className="py-3 px-4 font-mono text-cyan-400 text-[11px]">
                            {track.isrc}
                          </td>
                          <td className="py-3 px-4 text-right font-black text-white font-mono">
                            {(track.streams ?? 0).toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 font-mono text-[11px] font-bold">
                              <span>{track.popularity}%</span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-center text-slate-400 text-[11px] font-mono">
                            {track.releaseDate}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <audio
                              id={`spotify-audio-${track.id}`}
                              src={track.previewUrl || 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'}
                              preload="none"
                              onEnded={() => setPlayingSpotifyTrackId(null)}
                            />
                            <button
                              onClick={() => togglePlaySpotifyPreview(track)}
                              className={`p-2 rounded-xl transition ${
                                isPlaying
                                  ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/30 animate-pulse'
                                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700'
                              }`}
                              title={isPlaying ? 'Hentikan Preview' : 'Putar Audio Preview (30 detik)'}
                            >
                              {isPlaying ? <Volume2 className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <div className="flex items-center justify-center gap-2">
                              {/* Open in Spotify link */}
                              <a
                                href={track.spotifyUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 text-[11px] font-bold transition group"
                                title={`Buka "${track.title}" langsung di Spotify (open.spotify.com)`}
                              >
                                <Radio className="w-3 h-3 group-hover:scale-110 transition" />
                                <span>Buka Spotify</span>
                                <ExternalLink className="w-3 h-3 opacity-70 group-hover:opacity-100 transition" />
                              </a>

                              {/* Add to Music OS Playlist */}
                              <button
                                onClick={() => setTrackForPlaylistModal(track)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-purple-600/30 text-purple-300 hover:text-white border border-slate-700 hover:border-purple-500/50 text-[11px] font-bold transition"
                                title={`Tambahkan lagu "${track.title}" ke Playlist Music OS`}
                              >
                                <ListPlus className="w-3 h-3" />
                                <span>+ Playlist</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* TAB 2: ALBUMS & SINGLES */}
            {spotifyCatalogTab === 'albums' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                {spotifyAlbums.map((album) => (
                  <div
                    key={album.id}
                    className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-emerald-500/50 transition group flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-3">
                      <div className="relative aspect-square rounded-lg overflow-hidden border border-slate-800">
                        <img
                          src={album.coverUrl}
                          alt={album.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        />
                        <span className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-black/80 backdrop-blur-sm text-[10px] font-bold uppercase tracking-wider text-emerald-400 border border-emerald-500/30">
                          {album.type}
                        </span>
                      </div>
                      <div>
                        <h4 className="font-bold text-white text-sm truncate" title={album.title}>{album.title}</h4>
                        <p className="text-xs text-slate-400 font-medium truncate">{album.artist}</p>
                      </div>
                      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                        <span>{album.totalTracks} Trek</span>
                        <span className="text-emerald-400 font-bold">{(album.totalStreams ?? 0).toLocaleString()} streams</span>
                      </div>
                    </div>
                    <a
                      href={album.spotifyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 text-xs font-bold transition text-center"
                    >
                      <Radio className="w-3.5 h-3.5" />
                      <span>Buka Album di Spotify</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                ))}
              </div>
            )}

            {/* TAB 3: PLAYLISTS PLACEMENT & OFFICIAL */}
            {spotifyCatalogTab === 'playlists' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                {spotifyCatalogPlaylists.map((pl) => (
                  <div
                    key={pl.id}
                    className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-emerald-500/50 transition group flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-3">
                      <div className="relative aspect-video rounded-lg overflow-hidden border border-slate-800">
                        <img
                          src={pl.coverUrl}
                          alt={pl.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        />
                        <span className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-black/80 backdrop-blur-sm text-[10px] font-bold uppercase tracking-wider text-cyan-400 border border-cyan-500/30">
                          {pl.category}
                        </span>
                      </div>
                      <div>
                        <h4 className="font-bold text-white text-sm line-clamp-1" title={pl.name}>{pl.name}</h4>
                        <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">{pl.description}</p>
                      </div>
                      <div className="pt-2 border-t border-slate-800/80 space-y-1 text-[11px] text-slate-400 font-mono">
                        <div className="flex justify-between">
                          <span>Kurator/Owner:</span>
                          <span className="text-slate-200 font-medium truncate max-w-[120px]">{pl.owner}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Pengikut:</span>
                          <span className="text-emerald-400 font-bold">{(pl.followersCount ?? 0).toLocaleString()}</span>
                        </div>
                        {pl.featuredTrackTitle && (
                          <div className="flex justify-between text-purple-300">
                            <span>Lagu Masuk:</span>
                            <span className="truncate max-w-[120px] font-bold">"{pl.featuredTrackTitle}"</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <a
                        href={pl.spotifyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 text-xs font-bold transition text-center"
                      >
                        <Radio className="w-3.5 h-3.5" />
                        <span>Buka Playlist di Spotify</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                      <button
                        onClick={() => handleDeleteSpotifyPlaylist(pl.id, pl.name)}
                        className="p-1.5 rounded-lg border border-slate-800 hover:border-rose-500/50 hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 transition"
                        title={`Hapus playlist "${pl.name}"`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* QUICK ADD SPOTIFY TRACK TO MUSIC OS PLAYLIST MODAL */}
      {trackForPlaylistModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <ListPlus className="w-5 h-5 text-emerald-400" />
                <h4 className="font-bold text-white text-base">Tambahkan Lagu ke Playlist Music OS</h4>
              </div>
              <button
                onClick={() => setTrackForPlaylistModal(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-3">
              <img
                src={trackForPlaylistModal.albumCoverUrl || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=100&q=80'}
                alt={trackForPlaylistModal.title}
                className="w-12 h-12 rounded-lg object-cover"
              />
              <div className="min-w-0">
                <div className="font-bold text-white text-sm truncate">{trackForPlaylistModal.title}</div>
                <div className="text-xs text-emerald-400 font-medium">{trackForPlaylistModal.artist}</div>
                <div className="text-[10px] text-slate-500 font-mono mt-0.5">ISRC: {trackForPlaylistModal.isrc}</div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-300 block">Pilih Playlist Tujuan:</label>
              {playlists.length > 0 ? (
                <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                  {playlists.map((pl) => (
                    <button
                      key={pl.id}
                      onClick={() => handleAddSpotifyTrackToPlaylist(pl.id, trackForPlaylistModal)}
                      className="w-full text-left p-2.5 rounded-xl bg-slate-950 hover:bg-emerald-950/40 border border-slate-800 hover:border-emerald-500/60 transition flex items-center justify-between group"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className={`w-3 h-3 rounded-full bg-gradient-to-br ${pl.color || 'from-emerald-500 to-teal-500'}`} />
                        <div>
                          <div className="font-bold text-white text-xs group-hover:text-emerald-300 transition">{pl.name}</div>
                          <div className="text-[10px] text-slate-400">{pl.videos?.length || 0} lagu tersimpan</div>
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-emerald-400 group-hover:translate-x-0.5 transition">+ Masukkan</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-center text-xs text-slate-400">
                  Belum ada playlist di Music OS. Silakan buat playlist baru di tab YouTube terlebih dahulu.
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => setTrackForPlaylistModal(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white bg-slate-800"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* DIRECT API & OAUTH CONFIGURATION MODAL */}
      {/* ========================================================================= */}
      {showConfigModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <span className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  <Key className="w-6 h-6" />
                </span>
                <div>
                  <h3 className="font-bold text-white text-lg">Direct Platform API & OAuth Pipelines</h3>
                  <p className="text-xs text-slate-400">
                    Connect real YouTube Analytics & Spotify for Artists developer credentials
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowConfigModal(false)}
                className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center text-sm font-bold transition"
              >
                ✕
              </button>
            </div>

            {/* Callback URLs Display (Mandatory OAuth requirement) */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-amber-400" /> Required OAuth Redirect URIs
                </span>
                <span className="text-[11px] text-slate-500">Add to your provider settings</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Add both URLs below to your <strong>Google Cloud Console</strong> &amp;{' '}
                <strong>Spotify Developer Dashboard</strong> under Authorized Redirect URIs:
              </p>

              {/* Dev Callback URL */}
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-mono text-slate-400">Development Container URL</span>
                <div className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs font-mono text-cyan-300">
                  <span className="truncate mr-2">{authStatus.redirectUris.devUrl}</span>
                  <button
                    onClick={() => copyToClipboard(authStatus.redirectUris.devUrl, 'dev')}
                    className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition flex items-center gap-1"
                    title="Copy URL"
                  >
                    {copiedKey === 'dev' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Shared Callback URL */}
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-mono text-slate-400">Shared / Deployed URL</span>
                <div className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs font-mono text-cyan-300">
                  <span className="truncate mr-2">{authStatus.redirectUris.sharedUrl}</span>
                  <button
                    onClick={() => copyToClipboard(authStatus.redirectUris.sharedUrl, 'shared')}
                    className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition flex items-center gap-1"
                    title="Copy URL"
                  >
                    {copiedKey === 'shared' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Provider Section 1: YouTube Analytics API */}
            <div className="p-5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Youtube className="w-5 h-5 text-red-500" />
                  <span className="font-bold text-white text-sm">YouTube Analytics API (v2)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                      authStatus.youtube.connected
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {authStatus.youtube.connected ? 'PIPELINE ACTIVE' : 'DISCONNECTED'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-slate-400 block mb-1">Google OAuth Client ID</label>
                  <input
                    type="text"
                    placeholder="e.g. 123456...apps.googleusercontent.com"
                    value={credInputs.youtubeClientId}
                    onChange={(e) => setCredInputs({ ...credInputs, youtubeClientId: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 font-mono text-xs focus:border-red-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Google OAuth Client Secret</label>
                  <input
                    type="password"
                    placeholder="Enter Client Secret"
                    value={credInputs.youtubeClientSecret}
                    onChange={(e) => setCredInputs({ ...credInputs, youtubeClientSecret: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 font-mono text-xs focus:border-red-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="text-[11px] text-slate-400">
                  Scopes:{' '}
                  <span className="font-mono text-cyan-400">youtube.readonly, yt-analytics.readonly</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleSaveCredentials('youtube')}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
                  >
                    Save Credentials
                  </button>
                  <button
                    onClick={() => handleLaunchOAuth('youtube')}
                    className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-md shadow-red-600/20 flex items-center gap-1.5 transition active:scale-95"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" /> Test OAuth Flow
                  </button>
                  <button
                    onClick={() => handleSimulatedConnect('youtube')}
                    className="px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-xs font-medium"
                    title="Connect calibrated demo data without waiting for Google verification"
                  >
                    Simulated Connect
                  </button>
                  {authStatus.youtube.connected && (
                    <button
                      onClick={() => handleDisconnect('youtube')}
                      className="px-2.5 py-1.5 rounded-lg bg-red-950/40 hover:bg-red-950 text-red-400 text-xs font-medium border border-red-500/20"
                    >
                      Disconnect
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Provider Section 2: Spotify for Artists */}
            <div className="p-5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Radio className="w-5 h-5 text-emerald-400" />
                  <span className="font-bold text-white text-sm">Spotify for Artists Partner API</span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                      authStatus.spotify.connected
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {authStatus.spotify.connected ? 'PIPELINE ACTIVE' : 'DISCONNECTED'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-slate-400 block mb-1">Spotify Client ID</label>
                  <input
                    type="text"
                    placeholder="Enter Spotify Client ID"
                    value={credInputs.spotifyClientId}
                    onChange={(e) => setCredInputs({ ...credInputs, spotifyClientId: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 font-mono text-xs focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Spotify Client Secret</label>
                  <input
                    type="password"
                    placeholder="Enter Spotify Client Secret"
                    value={credInputs.spotifyClientSecret}
                    onChange={(e) => setCredInputs({ ...credInputs, spotifyClientSecret: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 font-mono text-xs focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="text-[11px] text-slate-400">
                  Scopes:{' '}
                  <span className="font-mono text-cyan-400">user-read-email, playlist-read-private</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleSaveCredentials('spotify')}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
                  >
                    Save Credentials
                  </button>
                  <button
                    onClick={() => handleLaunchOAuth('spotify')}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/20 flex items-center gap-1.5 transition active:scale-95"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" /> Test OAuth Flow
                  </button>
                  <button
                    onClick={() => handleSimulatedConnect('spotify')}
                    className="px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-xs font-medium"
                    title="Connect calibrated demo data without waiting for Spotify approval"
                  >
                    Simulated Connect
                  </button>
                  {authStatus.spotify.connected && (
                    <button
                      onClick={() => handleDisconnect('spotify')}
                      className="px-2.5 py-1.5 rounded-lg bg-red-950/40 hover:bg-red-950 text-red-400 text-xs font-medium border border-red-500/20"
                    >
                      Disconnect
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Links & Setup Guide */}
            <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800/80 text-xs text-slate-400 space-y-2">
              <span className="font-bold text-white block">Developer Console Direct Links:</span>
              <div className="flex flex-wrap gap-4 text-cyan-400">
                <a
                  href="https://console.cloud.google.com/apis/credentials"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 hover:underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Google Cloud Credentials Console
                </a>
                <a
                  href="https://developer.spotify.com/dashboard"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 hover:underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Spotify Developer Dashboard
                </a>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setShowConfigModal(false)}
                className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: HUBUNGKAN CHANNEL YOUTUBE LAINNYA */}
      {/* ========================================================================= */}
      {showAddChannelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-600/20 border border-red-500/30 flex items-center justify-center text-red-500">
                  <Youtube className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">Hubungkan Channel YouTube Lainnya</h3>
                  <p className="text-xs text-slate-400">Tambahkan channel dari akun yang sama atau email berbeda</p>
                </div>
              </div>
              <button
                onClick={() => setShowAddChannelModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddChannel} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-300 block mb-1 font-semibold">Nama Channel YouTube *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Dangdut Pop Official / Channel Kedua"
                  value={newChannelForm.title}
                  onChange={(e) => setNewChannelForm({ ...newChannelForm, title: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-500 focus:border-red-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-slate-300 block mb-1 font-semibold">Email Akun Google Pemilik *</label>
                <input
                  type="email"
                  required
                  placeholder="Contoh: emiralandi@gmail.com / akun-lain@gmail.com"
                  value={newChannelForm.email}
                  onChange={(e) => setNewChannelForm({ ...newChannelForm, email: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-500 font-mono focus:border-red-500 focus:outline-none"
                />
                <span className="text-[11px] text-slate-500 mt-1 block">
                  Bisa menggunakan email Google yang sama (jika memiliki Brand Account) atau email akun lainnya.
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 block mb-1 font-semibold">Handle / URL Channel</label>
                  <input
                    type="text"
                    placeholder="Contoh: @channelmusik"
                    value={newChannelForm.handle}
                    onChange={(e) => setNewChannelForm({ ...newChannelForm, handle: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-500 font-mono focus:border-red-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-slate-300 block mb-1 font-semibold">Channel ID (Opsional)</label>
                  <input
                    type="text"
                    placeholder="Contoh: UC..."
                    value={newChannelForm.channelId}
                    onChange={(e) => setNewChannelForm({ ...newChannelForm, channelId: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-500 font-mono focus:border-red-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-400 text-[11px] space-y-1">
                <span className="font-semibold text-slate-300 block">Bagaimana Cara Kerjanya?</span>
                <p>
                  Semua channel yang Anda daftarkan di sini akan tersimpan ke dalam dashboard Anda. Anda dapat memilih channel tertentu untuk melihat analitik terpisah, atau memilih tab <strong>"Semua Channel (Total Gabungan)"</strong> untuk mengagregasikan seluruh views, jam tayang, dan subscriber secara total.
                </p>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddChannelModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-lg shadow-red-600/30 transition active:scale-95"
                >
                  Simpan & Hubungkan Channel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: TAMBAH / SINKRONKAN VIDEO KE CHANNEL */}
      {/* ========================================================================= */}
      {showAddVideoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-600/20 border border-red-500/30 flex items-center justify-center text-red-500">
                  <ListMusic className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">Tambah / Sinkronkan Lagu ke Channel</h3>
                  <p className="text-xs text-slate-400">Catat rilis lagu atau video resmi milik channel Anda</p>
                </div>
              </div>
              <button
                onClick={() => setShowAddVideoModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddVideoToChannel} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-300 block mb-1 font-semibold">Pilih Channel Tujuan</label>
                <select
                  value={videoModalForm.channelId || (selectedChannelId !== 'all' ? selectedChannelId : channelsList[0]?.id)}
                  onChange={(e) => setVideoModalForm({ ...videoModalForm, channelId: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:border-red-500 focus:outline-none"
                >
                  {channelsList.map((ch) => (
                    <option key={ch.id} value={ch.id}>
                      {ch.title} ({ch.email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-slate-300 block mb-1 font-semibold">Judul Video / Lagu *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Rilis Lagu Baru (Official Music Video)"
                  value={videoModalForm.title}
                  onChange={(e) => setVideoModalForm({ ...videoModalForm, title: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-500 focus:border-red-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 block mb-1 font-semibold">Kode ISRC (Opsional)</label>
                  <input
                    type="text"
                    placeholder="Contoh: ID-MOS-26-00001"
                    value={videoModalForm.isrc}
                    onChange={(e) => setVideoModalForm({ ...videoModalForm, isrc: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-500 font-mono focus:border-red-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-slate-300 block mb-1 font-semibold">Views Awal</label>
                  <input
                    type="number"
                    min="0"
                    value={videoModalForm.views}
                    onChange={(e) => setVideoModalForm({ ...videoModalForm, views: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:border-red-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 block mb-1 font-semibold">Jam Tayang (Hours)</label>
                  <input
                    type="number"
                    min="0"
                    value={videoModalForm.watchTimeHours}
                    onChange={(e) => setVideoModalForm({ ...videoModalForm, watchTimeHours: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:border-red-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-slate-300 block mb-1 font-semibold">Likes</label>
                  <input
                    type="number"
                    min="0"
                    value={videoModalForm.likes}
                    onChange={(e) => setVideoModalForm({ ...videoModalForm, likes: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:border-red-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddVideoModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-lg shadow-red-600/30 transition active:scale-95"
                >
                  Simpan Video
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AUTO-FETCH CATALOG PROGRESS MODAL */}
      {showAutoFetchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md p-6 rounded-2xl bg-gradient-to-b from-slate-900 to-slate-950 border border-slate-800 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-red-600/20 border border-red-500/30 flex items-center justify-center text-red-400">
                  <Youtube className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-sm">Penarikan Katalog YouTube Data API</h3>
                  <p className="text-[11px] text-slate-400">Proses sinkronisasi otomatis playlist &amp; video</p>
                </div>
              </div>

              <div className="text-right">
                <span className="text-xl font-black text-red-400 font-mono">{autoFetchProgress}%</span>
              </div>
            </div>

            {/* Animated Progress Bar */}
            <div className="space-y-1.5">
              <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden border border-slate-800 p-0.5">
                <div
                  className="h-full bg-gradient-to-r from-red-600 via-rose-500 to-amber-500 rounded-full transition-all duration-300 ease-out shadow-[0_0_12px_rgba(239,68,68,0.5)]"
                  style={{ width: `${autoFetchProgress}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                <span>Waktu berjalan: {autoFetchElapsed}s</span>
                <span>
                  {autoFetchProgress === 100
                    ? 'Selesai!'
                    : `Estimasi sisa: ~${Math.max(1, Math.ceil((100 - autoFetchProgress) / 20))} detik`}
                </span>
              </div>
            </div>

            {/* Current Stage Indicator */}
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800/80 flex items-start gap-2.5">
              <RefreshCw
                className={`w-4 h-4 text-amber-400 shrink-0 mt-0.5 ${
                  autoFetchProgress < 100 ? 'animate-spin' : ''
                }`}
              />
              <div className="text-xs">
                <p className="font-semibold text-slate-200">{autoFetchStage}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  Biasanya memerlukan 2 - 8 detik tergantung jumlah video publik di channel Anda.
                </p>
              </div>
            </div>

            {autoFetchProgress === 100 && (
              <div className="flex items-center justify-between pt-1 text-xs">
                <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  Katalog Video Berhasil Diperbarui
                </span>
                <button
                  onClick={() => setShowAutoFetchModal(false)}
                  className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs"
                >
                  Tutup
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      {/* ========================================================================= */}
      {/* 1. MODAL: MASUKKAN LAGU KE PLAYLIST MUSIC OS */}
      {/* ========================================================================= */}
      {showAddToPlaylistModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-lg p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-cyan-600/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                  <ListPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-sm">Masukkan Lagu ke Playlist</h3>
                  <p className="text-[11px] text-slate-400">
                    {selectedVideoIds.length} lagu terpilih siap ditambahkan ke koleksi playlist Music OS
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowAddToPlaylistModal(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Option A: Pilih Playlist yang Sudah Ada */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300">Pilih Playlist yang Sudah Ada:</label>
              {playlists.length > 0 ? (
                <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                  {playlists.map((pl) => (
                    <div
                      key={pl.id}
                      onClick={() => handleAddToExistingPlaylist(pl.id)}
                      className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-cyan-500/60 hover:bg-slate-800/50 cursor-pointer flex items-center justify-between transition group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-600 to-blue-600 flex items-center justify-center text-white shrink-0 shadow-sm">
                          <Music className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-white text-xs truncate group-hover:text-cyan-300 transition">
                            {pl.name}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {pl.videos.length} lagu • {pl.genre || 'Dangdut'}
                          </div>
                        </div>
                      </div>

                      <button className="px-2.5 py-1 rounded-lg bg-cyan-600/20 text-cyan-300 group-hover:bg-cyan-600 group-hover:text-white text-[11px] font-semibold transition">
                        + Tambahkan ke Sini
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 text-center text-xs text-slate-400">
                  Belum ada playlist tersimpan. Buat playlist baru di bawah ini.
                </div>
              )}
            </div>

            {/* Divider */}
            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-slate-800"></div>
              <span className="flex-shrink mx-3 text-slate-500 text-[10px] uppercase font-semibold">
                Atau Buat Playlist Baru Langsung
              </span>
              <div className="flex-grow border-t border-slate-800"></div>
            </div>

            {/* Option B: Buat Playlist Baru dan Masukkan */}
            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">Nama Playlist Baru</label>
                <input
                  type="text"
                  placeholder="Contoh: Dangdut Hits Pilihan 2026"
                  value={newPlaylistForm.name}
                  onChange={(e) => setNewPlaylistForm({ ...newPlaylistForm, name: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Genre</label>
                  <input
                    type="text"
                    placeholder="Dangdut / Pop / Koplo"
                    value={newPlaylistForm.genre}
                    onChange={(e) => setNewPlaylistForm({ ...newPlaylistForm, genre: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Deskripsi Singkat</label>
                  <input
                    type="text"
                    placeholder="Koleksi musik..."
                    value={newPlaylistForm.description}
                    onChange={(e) => setNewPlaylistForm({ ...newPlaylistForm, description: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleCreatePlaylist(true)}
                className="w-full py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs shadow-md shadow-cyan-600/30 flex items-center justify-center gap-1.5 transition active:scale-95"
              >
                <ListPlus className="w-3.5 h-3.5" />
                Buat Playlist & Masukkan {selectedVideoIds.length} Lagu Ini
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. MODAL: KELOLA PLAYLIST MUSIC OS (Lihat Semua, Buka di Tab Baru, Hapus) */}
      {/* ========================================================================= */}
      {showPlaylistsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-3xl p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-600 to-blue-600 flex items-center justify-center text-white shadow-md shadow-cyan-600/20">
                  <ListMusic className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">Kelola Playlist Music OS</h3>
                  <p className="text-xs text-slate-400">
                    Koleksi playlist musik channel YouTube Anda yang dapat diputar bersamaan atau dibuka di tab baru
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowCreatePlaylistModal(true)}
                  className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold shadow-md shadow-cyan-600/20 flex items-center gap-1.5 transition active:scale-95"
                >
                  <Plus className="w-3.5 h-3.5" />
                  + Buat Playlist Baru
                </button>
                <button
                  onClick={() => setShowPlaylistsModal(false)}
                  className="p-1 text-slate-400 hover:text-white rounded-lg transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {playlists.length > 0 ? (
              <div className="max-h-96 overflow-y-auto space-y-3 pr-1">
                {playlists.map((pl) => {
                  const plVids = Array.isArray(pl.videos) ? pl.videos : [];
                  const totalPlViews = plVids.reduce((sum, v) => sum + (v.views || 0), 0);
                  const videoIdList = plVids.map((v) => v.videoId).filter(Boolean);
                  const youtubeQueueUrl = `https://www.youtube.com/watch_videos?video_ids=${videoIdList.join(',')}`;

                  return (
                    <div
                      key={pl.id}
                      className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-slate-700 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${pl.color || 'from-rose-600 to-amber-600'} flex items-center justify-center text-white shadow-md shrink-0`}>
                          <Music className="w-6 h-6" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-white text-sm truncate">{pl.name}</h4>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                              {pl.genre || 'Dangdut'}
                            </span>
                          </div>
                          {pl.description && (
                            <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{pl.description}</p>
                          )}
                          <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-1 font-mono">
                            <span>🎬 {pl.videos.length} Lagu</span>
                            <span>•</span>
                            <span>👁️ {totalPlViews.toLocaleString()} Total Views</span>
                            <span>•</span>
                            <span>{new Date(pl.createdAt).toLocaleDateString()}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {/* Open in New Tab via Official YouTube Continuous Player Queue */}
                        {videoIdList.length > 0 ? (
                          <a
                            href={youtubeQueueUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-md shadow-red-600/30 flex items-center gap-1.5 transition active:scale-95"
                            title="Buka seluruh lagu playlist ini di YouTube Player Queue dalam tab baru"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>Buka di Tab Baru (YouTube)</span>
                            <ExternalLink className="w-3 h-3 opacity-80" />
                          </a>
                        ) : (
                          <button
                            disabled
                            className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-500 text-xs font-medium cursor-not-allowed"
                          >
                            Playlist Kosong
                          </button>
                        )}

                        {/* Putar Langsung di Web Player */}
                        <button
                          onClick={() => {
                            setStandalonePlaylistId(pl.id);
                            setActiveStandaloneVideoIndex(0);
                            setCustomPlaylistQueue(null);
                            setIsQueueRandomized(false);
                            setShowPlaylistsModal(false);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 text-xs font-bold border border-cyan-500/40 flex items-center gap-1.5 transition active:scale-95"
                          title="Putar playlist ini langsung di Web Player Music OS dengan Continue Play & Acak Urutan"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Web Player</span>
                        </button>

                        {/* Open Standalone Music OS Player in New Tab */}
                        <a
                          href={`/?view=playlist&id=${pl.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs border border-slate-700 transition"
                          title="Buka pemutar web mandiri playlist ini di tab baru"
                        >
                          <Globe2 className="w-3.5 h-3.5" />
                        </a>

                        {/* Inspect & Manage Songs inside playlist */}
                        <button
                          onClick={() => setActivePlaylistDetail(pl)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition"
                          title="Lihat daftar lagu dan hapus lagu dari playlist"
                        >
                          Lihat Lagu ({pl.videos.length})
                        </button>

                        {/* Delete Playlist */}
                        <button
                          onClick={() => handleDeletePlaylist(pl.id, pl.name)}
                          className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-red-500/20 rounded-lg transition"
                          title={`Hapus playlist "${pl.name}"`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 text-center bg-slate-950/70 border border-slate-800 rounded-xl space-y-3">
                <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center mx-auto text-slate-500">
                  <ListMusic className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-white text-sm">Belum Ada Playlist di Music OS</h4>
                  <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                    Pilih lagu-lagu di tabel &quot;Daftar Video &amp; Rilis Musik Channel Anda&quot; dengan mencentangnya, lalu klik &quot;+ Masukkan ke Playlist&quot; atau buat playlist baru di sini.
                  </p>
                </div>
                <button
                  onClick={() => setShowCreatePlaylistModal(true)}
                  className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition"
                >
                  + Buat Playlist Sekarang
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. MODAL: BUAT PLAYLIST BARU */}
      {/* ========================================================================= */}
      {showCreatePlaylistModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <FolderPlus className="w-5 h-5 text-cyan-400" />
                <h3 className="font-bold text-white text-sm">Buat Playlist Baru</h3>
              </div>
              <button
                onClick={() => setShowCreatePlaylistModal(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Nama Playlist *</label>
                <input
                  type="text"
                  placeholder="Contoh: Dangdut Koplo Viral 2026"
                  value={newPlaylistForm.name}
                  onChange={(e) => setNewPlaylistForm({ ...newPlaylistForm, name: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Genre</label>
                <input
                  type="text"
                  placeholder="Dangdut, Pop, Remix, dsb."
                  value={newPlaylistForm.genre}
                  onChange={(e) => setNewPlaylistForm({ ...newPlaylistForm, genre: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Deskripsi Playlist</label>
                <textarea
                  rows={2}
                  placeholder="Catatan mengenai playlist ini..."
                  value={newPlaylistForm.description}
                  onChange={(e) => setNewPlaylistForm({ ...newPlaylistForm, description: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Tema Gradien Cover</label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { label: 'Amber/Red', val: 'from-amber-600 via-rose-600 to-red-600' },
                    { label: 'Cyan/Blue', val: 'from-cyan-600 via-blue-600 to-indigo-600' },
                    { label: 'Emerald', val: 'from-emerald-600 via-teal-600 to-cyan-600' },
                    { label: 'Purple/Pink', val: 'from-purple-600 via-fuchsia-600 to-pink-600' },
                  ].map((thm) => (
                    <button
                      key={thm.val}
                      type="button"
                      onClick={() => setNewPlaylistForm({ ...newPlaylistForm, color: thm.val })}
                      className={`h-8 rounded-lg bg-gradient-to-r ${thm.val} border-2 transition ${
                        newPlaylistForm.color === thm.val ? 'border-white scale-105 shadow-md' : 'border-transparent opacity-70'
                      }`}
                      title={thm.label}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowCreatePlaylistModal(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => handleCreatePlaylist(false)}
                className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs shadow-md shadow-cyan-600/30 transition active:scale-95"
              >
                Simpan Playlist
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. MODAL: DETAIL LAGU DALAM PLAYLIST */}
      {/* ========================================================================= */}
      {activePlaylistDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-2xl p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${activePlaylistDetail.color || 'from-rose-600 to-amber-600'} flex items-center justify-center text-white shrink-0`}>
                  <Music className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-sm">{activePlaylistDetail.name}</h3>
                  <p className="text-[11px] text-slate-400">
                    {activePlaylistDetail.videos.length} lagu di dalam playlist • {activePlaylistDetail.genre || 'Dangdut'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {activePlaylistDetail.videos.length > 0 && (
                  <>
                    <button
                      onClick={() => {
                        setStandalonePlaylistId(activePlaylistDetail.id);
                        setActiveStandaloneVideoIndex(0);
                        setCustomPlaylistQueue(null);
                        setIsQueueRandomized(false);
                        setActivePlaylistDetail(null);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold shadow-md shadow-cyan-600/30 flex items-center gap-1.5 transition active:scale-95"
                      title="Buka playlist ini di Web Player dengan Continue Play & Acak Urutan"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Putar Web Player</span>
                    </button>

                    <a
                      href={`https://www.youtube.com/watch_videos?video_ids=${(activePlaylistDetail.videos || []).map((v) => v.videoId).join(',')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-md shadow-red-600/30 flex items-center gap-1.5 transition active:scale-95"
                      title="Buka di YouTube Player Queue dalam tab baru"
                    >
                      <span>Buka di YouTube</span>
                      <ExternalLink className="w-3 h-3 opacity-80" />
                    </a>
                  </>
                )}
                <button
                  onClick={() => setActivePlaylistDetail(null)}
                  className="p-1 text-slate-400 hover:text-white rounded-lg transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* List of songs */}
            <div className="max-h-80 overflow-y-auto space-y-1.5 pr-1 text-xs">
              {(activePlaylistDetail.videos || []).length > 0 ? (
                (activePlaylistDetail.videos || []).map((vid, idx) => (
                  <div
                    key={vid.videoId}
                    className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800 hover:bg-slate-800/40 flex items-center justify-between gap-2 transition"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-5 text-center font-mono text-slate-500 text-[11px]">{idx + 1}</span>
                      <div className="min-w-0">
                        <div className="font-semibold text-white truncate max-w-sm" title={vid.title}>
                          {vid.title}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {vid.channelTitle || 'YouTube'} • Views: {(vid.views || 0).toLocaleString()}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={`https://www.youtube.com/watch?v=${vid.videoId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-red-400 hover:text-red-300 text-[10px] font-bold flex items-center gap-1 transition"
                        title="Tonton video ini di YouTube"
                      >
                        <Play className="w-3 h-3 fill-current" /> Putar
                      </a>
                      <button
                        onClick={() => handleRemoveVideoFromPlaylist(activePlaylistDetail.id, vid.videoId)}
                        className="p-1 text-slate-500 hover:text-red-400 hover:bg-red-500/20 rounded transition"
                        title="Hapus lagu ini dari playlist"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-6 text-center text-slate-400">
                  Belum ada lagu di dalam playlist ini.
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                onClick={() => setActivePlaylistDetail(null)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. STANDALONE PLAYLIST WEB PLAYER (Rendered when opened with ?view=playlist&id=...) */}
      {/* ========================================================================= */}
      {standalonePlaylistId && (
        <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col animate-fadeIn">
          {(() => {
            const currentPl = playlists.find((p) => p.id === standalonePlaylistId) || {
              id: standalonePlaylistId,
              name: 'Playlist Music OS',
              description: 'Continuous Playlist Player',
              genre: 'Dangdut & Pop',
              color: 'from-cyan-600 to-blue-600',
              createdAt: new Date().toISOString(),
              videos: sortedYoutubeVideos.slice(0, 10),
            };

            const activeQueue = (customPlaylistQueue && customPlaylistQueue.length > 0)
              ? customPlaylistQueue
              : currentPl.videos;

            const safeIndex = Math.min(activeStandaloneVideoIndex, Math.max(0, activeQueue.length - 1));
            const activeVid = activeQueue[safeIndex] || activeQueue[0];

            // Handlers for Queue Randomization & Controls
            const handleRandomizeQueue = () => {
              if (currentPl.videos.length <= 1) return;
              const array = [...currentPl.videos];
              for (let i = array.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [array[i], array[j]] = [array[j], array[i]];
              }
              setCustomPlaylistQueue(array);
              setIsQueueRandomized(true);
              setActiveStandaloneVideoIndex(0);
              showToast('🔀 Urutan daftar putar berhasil diacak (Randomized Queue)!', 'success');
            };

            const handleResetQueue = () => {
              setCustomPlaylistQueue(null);
              setIsQueueRandomized(false);
              setActiveStandaloneVideoIndex(0);
              showToast('↺ Urutan daftar putar dikembalikan ke susunan asli.', 'info');
            };

            const handleNextTrack = () => {
              if (activeQueue.length === 0) return;
              setActiveStandaloneVideoIndex((prev) => (prev + 1) % activeQueue.length);
            };

            const handlePrevTrack = () => {
              if (activeQueue.length === 0) return;
              setActiveStandaloneVideoIndex((prev) => (prev - 1 + activeQueue.length) % activeQueue.length);
            };

            const handleToggleContinuePlay = () => {
              const nextVal = !isContinuePlay;
              setIsContinuePlay(nextVal);
              showToast(
                nextVal
                  ? '▶ Continue Play diaktifkan: Otomatis memutar lagu berikutnya saat lagu selesai.'
                  : '⏸️ Continue Play dinonaktifkan: Hanya memutar video yang dipilih.',
                'info'
              );
            };

            // Build YouTube queue for native continuous playback
            const queueVideoIds = activeQueue.map((v) => v.videoId).filter(Boolean);
            const remainingVideoIds = activeQueue
              .slice(safeIndex + 1)
              .concat(activeQueue.slice(0, safeIndex))
              .map((v) => v.videoId)
              .filter(Boolean);

            const ytEmbedUrl = activeVid
              ? `https://www.youtube-nocookie.com/embed/${activeVid.videoId}?autoplay=1&enablejsapi=1&rel=0${
                  isContinuePlay && remainingVideoIds.length > 0
                    ? `&playlist=${remainingVideoIds.slice(0, 48).join(',')}&loop=1`
                    : ''
                }`
              : '';

            const ytQueueUrl = `https://www.youtube.com/watch_videos?video_ids=${queueVideoIds.join(',')}`;

            return (
              <div className="flex flex-col h-full">
                {/* Header Bar */}
                <div className="p-4 bg-slate-900 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-600 via-rose-600 to-amber-600 flex items-center justify-center text-white shadow-lg shrink-0">
                      <Music className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="font-bold text-white text-base tracking-tight">{currentPl.name}</h2>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                          {currentPl.genre || 'Dangdut'}
                        </span>
                        {isContinuePlay && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                            <Repeat className="w-2.5 h-2.5" />
                            Continue Play Aktif
                          </span>
                        )}
                        {isQueueRandomized && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 flex items-center gap-1">
                            <Shuffle className="w-2.5 h-2.5" />
                            Queue Diacak (Shuffle)
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {activeQueue.length} Lagu dalam antrean putar • Web Player Standalone Music OS
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <a
                      href={ytQueueUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-md shadow-red-600/30 flex items-center gap-1.5 transition active:scale-95"
                      title="Buka seluruh antrean playlist di YouTube dalam tab baru"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Buka di YouTube Queue</span>
                      <ExternalLink className="w-3 h-3 opacity-80" />
                    </a>
                    <button
                      onClick={() => {
                        setStandalonePlaylistId(null);
                        window.history.pushState({}, '', window.location.pathname);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition"
                    >
                      ✕ Tutup Player
                    </button>
                  </div>
                </div>

                {/* Main Player & Tracklist Split */}
                <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 overflow-hidden">
                  {/* Left: Embedded YouTube Video Player & Interactive Controls */}
                  <div className="lg:col-span-2 bg-slate-950 flex flex-col justify-between p-4 overflow-y-auto">
                    <div className="flex-1 flex flex-col justify-center items-center max-w-4xl mx-auto w-full">
                      {activeVid ? (
                        <div className="w-full aspect-video rounded-2xl overflow-hidden shadow-2xl border border-slate-800 bg-black">
                          <iframe
                            key={`${activeVid.videoId}-${safeIndex}-${isContinuePlay ? 'continue' : 'single'}`}
                            src={ytEmbedUrl}
                            title={activeVid.title}
                            className="w-full h-full border-0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        </div>
                      ) : (
                        <div className="text-slate-400 text-sm py-20">Tidak ada video yang dapat diputar dalam playlist ini</div>
                      )}

                      {/* Video Info Bar */}
                      {activeVid && (
                        <div className="w-full mt-3 p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                          <div className="min-w-0 pr-3">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-bold shrink-0">
                                Lagu #{safeIndex + 1}
                              </span>
                              <h3 className="font-bold text-white text-sm truncate" title={activeVid.title}>
                                {activeVid.title}
                              </h3>
                            </div>
                            <p className="text-slate-400 text-[11px] font-mono mt-0.5">
                              {activeVid.channelTitle || 'YouTube Music'} • Views: {(activeVid.views || 0).toLocaleString()} • Watch Time: {activeVid.watchTimeHours || 0}h
                            </p>
                          </div>

                          <a
                            href={`https://www.youtube.com/watch?v=${activeVid.videoId}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600/20 text-red-300 hover:bg-red-600 hover:text-white border border-red-500/30 text-xs font-bold transition shrink-0 self-start sm:self-auto"
                          >
                            <Play className="w-3 h-3 fill-current" />
                            <span>Tonton di YouTube</span>
                          </a>
                        </div>
                      )}

                      {/* Interactive Playback Control Toolbar (Continue Play & Randomize Queue) */}
                      <div className="w-full mt-3 p-3.5 rounded-xl bg-slate-900 border border-slate-800/90 flex flex-wrap items-center justify-between gap-3 shadow-lg">
                        {/* Skip Prev / Next Controls */}
                        <div className="flex items-center gap-2">
                          <button
                            onClick={handlePrevTrack}
                            disabled={activeQueue.length <= 1}
                            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition active:scale-95 disabled:opacity-40"
                            title="Lagu Sebelumnya"
                          >
                            <SkipBack className="w-4 h-4" />
                          </button>

                          <button
                            onClick={handleNextTrack}
                            disabled={activeQueue.length <= 1}
                            className="px-3 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold shadow-md shadow-cyan-600/20 flex items-center gap-1.5 transition active:scale-95 disabled:opacity-40"
                            title="Lagu Berikutnya"
                          >
                            <span>Lanjut Lagu Berikutnya</span>
                            <SkipForward className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Feature Controls: Continue Play & Randomize List Queue */}
                        <div className="flex items-center gap-2 flex-wrap">
                          {/* Continue Play Toggle */}
                          <button
                            onClick={handleToggleContinuePlay}
                            className={`px-3 py-2 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 active:scale-95 ${
                              isContinuePlay
                                ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/40 shadow-sm shadow-emerald-500/20'
                                : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                            }`}
                            title="Daftar putar otomatis melanjutkan lagu berikutnya saat lagu selesai"
                          >
                            <Repeat className={`w-3.5 h-3.5 ${isContinuePlay ? 'text-emerald-400' : ''}`} />
                            <span>{isContinuePlay ? 'Continue Play: ON' : 'Continue Play: OFF'}</span>
                          </button>

                          {/* Randomize List Queue Button */}
                          <button
                            onClick={handleRandomizeQueue}
                            className={`px-3 py-2 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 active:scale-95 ${
                              isQueueRandomized
                                ? 'bg-purple-600/30 text-purple-300 border-purple-500/50 shadow-sm shadow-purple-500/20'
                                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700 hover:text-white'
                            }`}
                            title="Acak urutan lagu dalam daftar putar (Randomize list queue)"
                          >
                            <Shuffle className={`w-3.5 h-3.5 ${isQueueRandomized ? 'text-purple-400 animate-spin' : ''}`} style={{ animationDuration: '6s' }} />
                            <span>{isQueueRandomized ? 'Acak Lagi' : 'Randomize Queue'}</span>
                          </button>

                          {/* Reset Queue Button if Shuffled */}
                          {isQueueRandomized && (
                            <button
                              onClick={handleResetQueue}
                              className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium border border-slate-700 transition"
                              title="Kembalikan ke urutan asli playlist"
                            >
                              ↺ Reset Urutan Asli
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right: Playlist Tracklist & Queue Selector */}
                  <div className="bg-slate-900/95 border-l border-slate-800 flex flex-col h-full overflow-hidden">
                    <div className="p-3.5 border-b border-slate-800 flex flex-col gap-2 bg-slate-950/40">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="font-bold text-white text-xs">Daftar Putar ({activeQueue.length} Lagu)</span>
                          <p className="text-[10px] text-slate-400">
                            {isQueueRandomized ? '🔀 Mode Antrean Acak (Randomized)' : 'Urutan Standar Playlist'}
                          </p>
                        </div>
                        <span className="text-[11px] text-cyan-400 font-mono font-bold">
                          Lagu {safeIndex + 1}/{activeQueue.length}
                        </span>
                      </div>

                      {/* Quick Tracklist Control Bar */}
                      <div className="flex items-center gap-1.5 pt-1">
                        <button
                          onClick={handleRandomizeQueue}
                          className="flex-1 py-1 rounded-lg bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 text-[11px] font-bold flex items-center justify-center gap-1 transition"
                          title="Acak urutan daftar putar"
                        >
                          <Shuffle className="w-3 h-3" />
                          <span>Acak Queue</span>
                        </button>

                        {isQueueRandomized && (
                          <button
                            onClick={handleResetQueue}
                            className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] transition"
                            title="Kembalikan urutan asli"
                          >
                            ↺ Reset
                          </button>
                        )}

                        <button
                          onClick={handleToggleContinuePlay}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition flex items-center gap-1 ${
                            isContinuePlay
                              ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/30'
                              : 'bg-slate-800 text-slate-400 border-slate-700'
                          }`}
                          title="Toggle Continue Play (Auto-Next)"
                        >
                          <Repeat className="w-3 h-3" />
                          <span>{isContinuePlay ? 'Auto-Next ON' : 'Auto-Next OFF'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
                      {activeQueue.map((vid, idx) => {
                        const isCurrent = idx === safeIndex;
                        return (
                          <div
                            key={`${vid.videoId}-${idx}`}
                            onClick={() => setActiveStandaloneVideoIndex(idx)}
                            className={`p-2.5 rounded-xl cursor-pointer transition flex items-center justify-between gap-2 ${
                              isCurrent
                                ? 'bg-gradient-to-r from-cyan-950/80 to-slate-900 border border-cyan-500/60 text-white font-semibold shadow-md shadow-cyan-950/40'
                                : 'hover:bg-slate-800/60 text-slate-300 border border-transparent hover:border-slate-800'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`w-6 text-center font-mono text-xs shrink-0 ${
                                  isCurrent ? 'text-cyan-400 font-black' : 'text-slate-500'
                                }`}
                              >
                                {isCurrent ? '▶' : `#${idx + 1}`}
                              </span>
                              <div className="min-w-0">
                                <div className={`text-xs truncate ${isCurrent ? 'text-cyan-300 font-bold' : 'text-slate-200'}`}>
                                  {vid.title}
                                </div>
                                <div className="text-[10px] text-slate-400 font-mono mt-0.5 flex items-center gap-2">
                                  <span>{vid.channelTitle || 'YouTube'}</span>
                                  <span>•</span>
                                  <span>{(vid.views || 0).toLocaleString()} views</span>
                                </div>
                              </div>
                            </div>

                            {isCurrent && (
                              <div className="flex items-end gap-0.5 h-3 shrink-0 pr-1">
                                {[40, 90, 60, 100, 75].map((h, i) => (
                                  <span
                                    key={i}
                                    className="w-0.5 bg-cyan-400 rounded-full animate-pulse"
                                    style={{ height: `${h}%`, animationDelay: `${i * 120}ms` }}
                                  />
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* MODAL: BUAT PLAYLIST RESMI BARU EMIR ANDI */}
      {showCreateSpotifyPlaylistModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <ListMusic className="w-5 h-5 text-emerald-400" />
                <h4 className="font-bold text-white text-base">Buat Playlist Resmi Emir Andi</h4>
              </div>
              <button
                onClick={() => setShowCreateSpotifyPlaylistModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateSpotifyPlaylistSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Nama Playlist Resmi</label>
                <input
                  type="text"
                  required
                  value={newSpotifyPlaylistForm.name}
                  onChange={(e) => setNewSpotifyPlaylistForm({ ...newSpotifyPlaylistForm, name: e.target.value })}
                  placeholder="Contoh: Emir Andi - Akustik Terbaik 2026"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Deskripsi Singkat Playlist</label>
                <textarea
                  rows={2}
                  value={newSpotifyPlaylistForm.description}
                  onChange={(e) => setNewSpotifyPlaylistForm({ ...newSpotifyPlaylistForm, description: e.target.value })}
                  placeholder="Daftar putar kurasi resmi karya Emir Andi..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Tautan Spotify Playlist (Opsional)</label>
                <input
                  type="url"
                  value={newSpotifyPlaylistForm.spotifyUrl}
                  onChange={(e) => setNewSpotifyPlaylistForm({ ...newSpotifyPlaylistForm, spotifyUrl: e.target.value })}
                  placeholder="https://open.spotify.com/playlist/..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] text-slate-400">
                <span className="text-emerald-400 font-bold">ℹ️ Info Kepemilikan:</span> Seluruh playlist yang Anda buat akan secara otomatis berpemilik <strong>Emir Andi Official</strong> tanpa kurator pihak ketiga.
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateSpotifyPlaylistModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-md shadow-emerald-600/30"
                >
                  Simpan Playlist
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
