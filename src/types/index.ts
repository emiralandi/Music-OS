export type UserRole = 
  | 'super_admin' 
  | 'label_admin' 
  | 'music_manager' 
  | 'distribution_manager' 
  | 'analyst';

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  organizationId: string;
  status: 'active' | 'invited' | 'suspended';
  avatarUrl?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Organization {
  id: string;
  name: string;
  code: string;
  description: string;
  logoUrl?: string;
  createdAt: string;
  createdBy: string;
}

export interface Artist {
  id: string;
  name: string;
  stageName: string;
  organizationId: string;
  bio: string;
  primaryGenre: string;
  avatarUrl?: string;
  status: 'active' | 'on_break' | 'archived';
  channelsCount?: number;
  songsCount?: number;
  monthlyListeners?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Genre {
  id: string;
  name: string;
  slug: string;
  description: string;
  bpmRange: string;
  defaultDriveFolder: string;
  organizationId: string;
  color?: string;
  createdAt: string;
}

export type PlatformType = 'youtube' | 'spotify' | 'tiktok' | 'instagram' | 'apple_music';

export interface Channel {
  id: string;
  name: string;
  platform: PlatformType;
  channelUrl: string;
  organizationId: string;
  artistIds: string[];
  subscriberCount: number;
  status: 'active' | 'pending' | 'disconnected';
  lastSyncedAt?: string;
  autoRefreshEnabled?: boolean;
  autoRefreshIntervalMinutes?: number;
  totalViews?: number;
  engagementRate?: number;
  createdAt: string;
}

export interface ChannelSummaryReport {
  totalChannels: number;
  totalViews: number;
  totalSubscribers: number;
  totalVideos: number;
  totalWatchTimeHours: number;
  subscriberGrowthRate: number;
  subscriberGrowthNet: number;
  averageEngagementRate: number;
  channelBreakdown: Array<{
    id: string;
    title: string;
    handle: string;
    platform: PlatformType;
    subscribers: number;
    views: number;
    videos: number;
    engagementRate: number;
    shareOfTotalViewsPct: number;
    autoRefreshEnabled: boolean;
    autoRefreshIntervalMinutes: number;
    lastSyncedAt?: string;
  }>;
}

export interface HistoricalTrendDayPoint {
  date: string;
  label: string;
  dayIndex: number;
  [key: string]: any;
}

export interface ChannelTrendMeta {
  id: string;
  title: string;
  handle: string;
  currentSubscribers: number;
  currentViews: number;
  subs30dGain: number;
  views30dGain: number;
  subs30dGrowthPct: number;
  views30dGrowthPct: number;
}

export interface ChannelHistoricalTrendsResponse {
  success: boolean;
  daysCount: number;
  timeline: HistoricalTrendDayPoint[];
  channels: ChannelTrendMeta[];
  generatedAt: string;
}

export type SongProductionStatus = 
  | 'GENERATED'
  | 'PENDING_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'ASSIGNED_TO_ALBUM'
  | 'READY_FOR_DISTRIBUTION'
  | 'DISTRIBUTED'
  | 'PUBLISHED';

export type SongDistributionStatus = 
  | 'NOT_QUEUED'
  | 'QUEUED'
  | 'SUBMITTED'
  | 'LIVE';

export interface Song {
  id: string;
  title: string;
  artistId: string;
  artistName: string;
  genreId: string;
  genreName: string;
  organizationId: string;
  albumId?: string;
  albumTitle?: string;
  durationSeconds: number;
  audioUrl?: string;
  driveFileId?: string;
  lyrics?: string;
  language: string;
  bpm?: number;
  musicalKey?: string;
  productionDate: string;
  productionStatus: SongProductionStatus;
  distributionStatus: SongDistributionStatus;
  viralPotentialScore?: number;
  streamingCount?: number;
  youtubeViews?: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type AlbumReleaseType = 'album' | 'ep' | 'single';

export type AlbumStatus = 
  | 'DRAFT'
  | 'METADATA_VALIDATED'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'DISTRIBUTION_QUEUED'
  | 'SUBMITTED'
  | 'LIVE';

export interface Album {
  id: string;
  title: string;
  organizationId: string;
  primaryArtistId: string;
  primaryArtistName: string;
  featuredArtists?: string;
  genreId: string;
  genreName: string;
  releaseType: AlbumReleaseType;
  trackCount: number;
  songIds: string[];
  status: AlbumStatus;
  coverArtworkUrl?: string;
  copyrightNotice?: string;
  releaseDate?: string;
  submissionDate?: string;
  upcCode?: string;
  createdAt: string;
  updatedAt: string;
}

export type DistributionWorkflowStatus = 
  | 'DRAFT'
  | 'VALIDATION'
  | 'READY_FOR_APPROVAL'
  | 'APPROVED'
  | 'READY_TO_SUBMIT'
  | 'SUBMITTED'
  | 'PROCESSING'
  | 'DISTRIBUTED'
  | 'LIVE';

export interface DistributionRecord {
  id: string;
  albumId: string;
  albumTitle: string;
  organizationId: string;
  distributor: 'distrokid' | 'tunecore' | 'cdbaby' | 'custom';
  submissionDate?: string;
  requestedReleaseDate: string;
  liveDate?: string;
  status: DistributionWorkflowStatus;
  checklistNotes?: string;
  upcOrIsrn?: string;
  createdAt: string;
  updatedAt: string;
}

export type IntegrationType = 'google_drive' | 'google_sheets' | 'n8n' | 'youtube' | 'spotify';

export interface IntegrationConfig {
  id: string;
  organizationId: string;
  type: IntegrationType;
  name: string;
  status: 'connected' | 'not_connected' | 'pending' | 'demo_mode';
  configPayload: {
    folderPath?: string;
    folderId?: string;
    spreadsheetId?: string;
    worksheetName?: string;
    columnMappings?: Record<string, string>;
    n8nBaseUrl?: string;
    webhookAuthHeader?: string;
    apiKeySet?: boolean;
    channelId?: string;
  };
  lastSyncAt?: string;
  lastSyncStatus?: 'success' | 'warning' | 'error';
  lastSyncMessage?: string;
  createdAt: string;
}

export type AutomationEventType = 
  | 'song.created'
  | 'song.updated'
  | 'song.approved'
  | 'album.ready'
  | 'artwork.generated'
  | 'distribution.approved'
  | 'release.scheduled'
  | 'performance.updated'
  | 'channel.synced'
  | 'automation.failed';

export interface AutomationJob {
  id: string;
  organizationId: string;
  eventType: AutomationEventType;
  workflowName: string;
  webhookUrl: string;
  status: 'PENDING' | 'TRIGGERED' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'RETRYING';
  entityId?: string;
  payload: Record<string, unknown>;
  responseLog?: string;
  statusCode?: number;
  executionDurationMs?: number;
  timestamp: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  organizationId: string;
  userId: string;
  userEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  timestamp: string;
}

// -------------------------------------------------------------
// Direct Platform Analytics Types (YouTube & Spotify)
// -------------------------------------------------------------

export interface YouTubeTrafficSource {
  source: string;
  percentage: number;
  views: number;
}

export interface YouTubeDemographic {
  region: string;
  percentage: number;
  views: number;
}

export interface YouTubeVideoMetric {
  videoId: string;
  title: string;
  isrc?: string;
  publishedAt: string;
  views: number;
  watchTimeHours: number;
  likes: number;
  retentionPct: number;
  ctrPct: number;
  channelId?: string;
  channelTitle?: string;
  trafficSources: YouTubeTrafficSource[];
  topCountries: YouTubeDemographic[];
}

export interface MusicPlaylist {
  id: string;
  name: string;
  description?: string;
  genre?: string;
  color?: string;
  createdAt: string;
  updatedAt?: string;
  videos: YouTubeVideoMetric[];
}

export interface SpotifyAudienceSegment {
  tier: 'super' | 'moderate' | 'light' | 'programmed';
  label: string;
  description: string;
  percentage: number;
  listenersCount: number;
  streamsCount: number;
  streamsPerListener: number;
}

export interface SpotifyPlaylistPlacement {
  id: string;
  name: string;
  curator: string;
  type: 'editorial' | 'algorithmic' | 'user';
  streams30d: number;
  followerCount: number;
  addedDate: string;
}

export interface PlatformConnectionStatus {
  platform: 'youtube' | 'spotify';
  status: 'connected' | 'syncing' | 'error' | 'disconnected';
  channelOrArtistName: string;
  externalId: string;
  lastSyncAt: string;
  scopes: string[];
  totalFollowersOrSubs: number;
  totalCatalogStreamsOrViews: number;
}

// -------------------------------------------------------------
// Revenue Intelligence & Royalty Statement Types
// -------------------------------------------------------------

export interface RoyaltyStatementRow {
  saleMonth: string;
  store: string;
  artist: string;
  title: string;
  isrc: string;
  quantity: number;
  royaltyType: string;
  country: string;
  grossAmount: number;
  distroFee: number;
  netRoyalty: number;
}

export interface ArtistRecoupment {
  artistId: string;
  artistName: string;
  advanceAmount: number;
  accumulatedEarnings: number;
  recoupedAmount: number;
  remainingAdvance: number;
  isRecouped: boolean;
}

export interface RevenueSummary {
  totalGross: number;
  totalNet: number;
  totalDistroFees: number;
  totalStreams: number;
  blendedPerStreamRate: number;
  labelShareAmount: number;
  artistShareAmount: number;
  dspBreakdown: Array<{ dsp: string; gross: number; percentage: number; streams: number }>;
  topTracks: Array<{ title: string; isrc: string; artist: string; gross: number; streams: number }>;
  countryBreakdown: Array<{ country: string; gross: number; streams: number; percentage: number }>;
  monthlyTrend: Array<{ month: string; gross: number; net: number; streams: number }>;
  artistRecoupments: ArtistRecoupment[];
  processedRowsCount: number;
  parsedAt: string;
}

export interface SpotifyTrackItem {
  id: string;
  title: string;
  artist: string;
  album: string;
  albumCoverUrl?: string;
  isrc: string;
  durationMs: number;
  popularity: number;
  streams: number;
  releaseDate: string;
  previewUrl?: string;
  spotifyUrl: string;
}

export interface SpotifyAlbumItem {
  id: string;
  title: string;
  artist: string;
  type: 'album' | 'single' | 'ep';
  releaseDate: string;
  totalTracks: number;
  totalStreams: number;
  coverUrl: string;
  spotifyUrl: string;
}

export interface SpotifyPlaylistItem {
  id: string;
  name: string;
  description: string;
  owner: string;
  category: 'editorial' | 'algorithmic' | 'artist' | 'user';
  totalTracks: number;
  followersCount: number;
  coverUrl: string;
  spotifyUrl: string;
  featuredTrackTitle?: string;
}

export interface SpotifyCatalogData {
  success: boolean;
  connected: boolean;
  artistId: string;
  artistName: string;
  monthlyListeners: number;
  followerCount: number;
  totalStreams: number;
  tracks: SpotifyTrackItem[];
  albums: SpotifyAlbumItem[];
  playlists: SpotifyPlaylistItem[];
  lastSyncedAt?: string;
}

export type RbacPermissionKey = string;
export type RolePermissionMapping = Record<string, Record<string, boolean>>;

