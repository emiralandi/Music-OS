/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { YouTubeVideoMetric, SpotifyAudienceSegment, SpotifyPlaylistPlacement } from '../types';

export interface OAuthUrlOptions {
  clientId: string;
  redirectUri: string;
  scopes: string[];
  state?: string;
  promptConsent?: boolean;
}

/**
 * Builds the authorization URL for Spotify for Artists / Spotify Web API
 */
export function buildSpotifyAuthUrl({
  clientId,
  redirectUri,
  scopes,
  state = 'spotify',
}: OAuthUrlOptions): string {
  if (!clientId) {
    throw new Error('Spotify Client ID is required');
  }
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    scope: scopes.join(' '),
    state: state,
    show_dialog: 'true',
  });
  return `https://accounts.spotify.com/authorize?${params.toString()}`;
}

/**
 * Builds the authorization URL for Google / YouTube Analytics API
 */
export function buildYouTubeAuthUrl({
  clientId,
  redirectUri,
  scopes,
  state = 'youtube',
  promptConsent = true,
}: OAuthUrlOptions): string {
  if (!clientId) {
    throw new Error('Google/YouTube Client ID is required');
  }
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: scopes.join(' '),
    access_type: 'offline',
    state: state,
    ...(promptConsent ? { prompt: 'consent' } : {}),
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

/**
 * Validates incoming OAuth callback parameters
 */
export function validateOAuthCallbackParams(query: Record<string, any>): {
  isValid: boolean;
  code?: string;
  state?: string;
  error?: string;
  platform?: 'spotify' | 'youtube' | 'external';
} {
  if (query.error) {
    return {
      isValid: false,
      error: String(query.error_description || query.error),
    };
  }

  if (!query.code || typeof query.code !== 'string') {
    return {
      isValid: false,
      error: 'Missing authorization code in OAuth callback',
    };
  }

  const stateStr = String(query.state || '').toLowerCase();
  let platform: 'spotify' | 'youtube' | 'external' = 'external';
  if (stateStr.includes('spotify')) {
    platform = 'spotify';
  } else if (stateStr.includes('youtube') || stateStr.includes('google')) {
    platform = 'youtube';
  }

  return {
    isValid: true,
    code: query.code,
    state: query.state ? String(query.state) : undefined,
    platform,
  };
}

/**
 * Masks sensitive client credentials or API keys for safe UI display
 */
export function maskApiKey(key?: string): string {
  if (!key || key.length <= 8) return '••••••••';
  const prefix = key.slice(0, 4);
  const suffix = key.slice(-4);
  return `${prefix}••••••••${suffix}`;
}

/**
 * Aggregates summary KPIs from a list of YouTube video metrics
 */
export function calculateYouTubeKpis(videos: YouTubeVideoMetric[]) {
  const totalViews = videos.reduce((acc, v) => acc + (v.views || 0), 0);
  const totalWatchTimeHours = videos.reduce((acc, v) => acc + (v.watchTimeHours || 0), 0);
  const totalLikes = videos.reduce((acc, v) => acc + (v.likes || 0), 0);
  
  const averageRetention = videos.length > 0
    ? Number((videos.reduce((acc, v) => acc + (v.retentionPct || 0), 0) / videos.length).toFixed(1))
    : 0;

  const averageCtr = videos.length > 0
    ? Number((videos.reduce((acc, v) => acc + (v.ctrPct || 0), 0) / videos.length).toFixed(1))
    : 0;

  // Approximate Content ID royalty calculation (RPM standard $4.84 per 1k views)
  const estimatedContentIdRevenue = Number(((totalViews / 1000) * 4.84).toFixed(2));

  return {
    totalViews,
    totalWatchTimeHours,
    totalLikes,
    averageRetention,
    averageCtr,
    estimatedContentIdRevenue,
  };
}

/**
 * Aggregates Spotify Fan Study tier metrics
 */
export function calculateSpotifyFanStudyMetrics(segments: SpotifyAudienceSegment[]) {
  const totalListeners = segments.reduce((acc, s) => acc + (s.listenersCount || 0), 0);
  const totalStreams = segments.reduce((acc, s) => acc + (s.streamsCount || 0), 0);
  
  const superListenersSegment = segments.find((s) => s.tier === 'super');
  const superListenersPct = superListenersSegment ? superListenersSegment.percentage : 0;
  const superListenersStreamShare = superListenersSegment && totalStreams > 0
    ? Number(((superListenersSegment.streamsCount / totalStreams) * 100).toFixed(1))
    : 0;

  return {
    totalListeners,
    totalStreams,
    superListenersPct,
    superListenersStreamShare,
  };
}
