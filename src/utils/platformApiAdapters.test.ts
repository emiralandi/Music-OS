/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { test, describe } from 'node:test';
import assert from 'node:assert';
import {
  buildSpotifyAuthUrl,
  buildYouTubeAuthUrl,
  validateOAuthCallbackParams,
  maskApiKey,
  calculateYouTubeKpis,
  calculateSpotifyFanStudyMetrics,
} from './platformApiAdapters.js';

describe('platformApiAdapters', () => {
  describe('buildSpotifyAuthUrl', () => {
    test('constructs valid Spotify authorization URL with scopes and redirect_uri', () => {
      const url = buildSpotifyAuthUrl({
        clientId: 'sp_client_123',
        redirectUri: 'https://ais-dev.run.app/auth/callback',
        scopes: ['user-read-email', 'playlist-read-private'],
        state: 'spotify_org_1',
      });

      assert.ok(url.startsWith('https://accounts.spotify.com/authorize?'));
      const parsed = new URL(url);
      assert.strictEqual(parsed.searchParams.get('client_id'), 'sp_client_123');
      assert.strictEqual(parsed.searchParams.get('redirect_uri'), 'https://ais-dev.run.app/auth/callback');
      assert.strictEqual(parsed.searchParams.get('response_type'), 'code');
      assert.strictEqual(parsed.searchParams.get('scope'), 'user-read-email playlist-read-private');
      assert.strictEqual(parsed.searchParams.get('state'), 'spotify_org_1');
      assert.strictEqual(parsed.searchParams.get('show_dialog'), 'true');
    });

    test('throws error if clientId is missing', () => {
      assert.throws(() => {
        buildSpotifyAuthUrl({
          clientId: '',
          redirectUri: 'https://ais-dev.run.app/auth/callback',
          scopes: ['user-read-email'],
        });
      }, /Spotify Client ID is required/);
    });
  });

  describe('buildYouTubeAuthUrl', () => {
    test('constructs valid Google / YouTube authorization URL with required scopes', () => {
      const url = buildYouTubeAuthUrl({
        clientId: 'google_client_456',
        redirectUri: 'https://ais-dev.run.app/auth/callback',
        scopes: [
          'https://www.googleapis.com/auth/youtube.readonly',
          'https://www.googleapis.com/auth/yt-analytics.readonly',
        ],
        state: 'youtube_label_2026',
      });

      assert.ok(url.startsWith('https://accounts.google.com/o/oauth2/v2/auth?'));
      const parsed = new URL(url);
      assert.strictEqual(parsed.searchParams.get('client_id'), 'google_client_456');
      assert.strictEqual(parsed.searchParams.get('redirect_uri'), 'https://ais-dev.run.app/auth/callback');
      assert.strictEqual(parsed.searchParams.get('access_type'), 'offline');
      assert.strictEqual(parsed.searchParams.get('prompt'), 'consent');
      assert.ok(parsed.searchParams.get('scope')?.includes('youtube.readonly'));
    });
  });

  describe('validateOAuthCallbackParams', () => {
    test('returns invalid when error parameter is present', () => {
      const res = validateOAuthCallbackParams({
        error: 'access_denied',
        error_description: 'The user denied request',
      });
      assert.strictEqual(res.isValid, false);
      assert.strictEqual(res.error, 'The user denied request');
    });

    test('returns invalid when code is missing', () => {
      const res = validateOAuthCallbackParams({
        state: 'spotify',
      });
      assert.strictEqual(res.isValid, false);
      assert.ok(res.error?.includes('Missing authorization code'));
    });

    test('parses spotify callback correctly', () => {
      const res = validateOAuthCallbackParams({
        code: 'auth_code_xyz789',
        state: 'spotify_auth_session',
      });
      assert.strictEqual(res.isValid, true);
      assert.strictEqual(res.code, 'auth_code_xyz789');
      assert.strictEqual(res.platform, 'spotify');
    });

    test('parses youtube callback correctly', () => {
      const res = validateOAuthCallbackParams({
        code: 'google_code_abc123',
        state: 'youtube_label_sync',
      });
      assert.strictEqual(res.isValid, true);
      assert.strictEqual(res.code, 'google_code_abc123');
      assert.strictEqual(res.platform, 'youtube');
    });
  });

  describe('maskApiKey', () => {
    test('masks API key revealing only outer 4 characters', () => {
      assert.strictEqual(maskApiKey('sp_test_secret_key_123456789'), 'sp_t••••••••6789');
    });

    test('handles short or undefined keys gracefully', () => {
      assert.strictEqual(maskApiKey('abc'), '••••••••');
      assert.strictEqual(maskApiKey(undefined), '••••••••');
    });
  });

  describe('calculateYouTubeKpis', () => {
    test('accurately calculates sum of views, watch time, and averages', () => {
      const mockVideos = [
        {
          videoId: 'v1',
          title: 'Track 1',
          publishedAt: '2026-02-01',
          views: 100000,
          watchTimeHours: 5000,
          likes: 8000,
          retentionPct: 70.0,
          ctrPct: 10.0,
          trafficSources: [],
          topCountries: [],
        },
        {
          videoId: 'v2',
          title: 'Track 2',
          publishedAt: '2026-02-10',
          views: 200000,
          watchTimeHours: 10000,
          likes: 12000,
          retentionPct: 60.0,
          ctrPct: 8.0,
          trafficSources: [],
          topCountries: [],
        },
      ];

      const kpis = calculateYouTubeKpis(mockVideos);
      assert.strictEqual(kpis.totalViews, 300000);
      assert.strictEqual(kpis.totalWatchTimeHours, 15000);
      assert.strictEqual(kpis.totalLikes, 20000);
      assert.strictEqual(kpis.averageRetention, 65.0);
      assert.strictEqual(kpis.averageCtr, 9.0);
      assert.strictEqual(kpis.estimatedContentIdRevenue, 1452.00); // 300 * 4.84
    });
  });

  describe('calculateSpotifyFanStudyMetrics', () => {
    test('calculates total listeners, streams, and super listener share', () => {
      const segments = [
        {
          tier: 'super' as const,
          label: 'Super Listeners',
          description: '',
          percentage: 5.0,
          listenersCount: 5000,
          streamsCount: 50000,
          streamsPerListener: 10,
        },
        {
          tier: 'moderate' as const,
          label: 'Moderate Listeners',
          description: '',
          percentage: 25.0,
          listenersCount: 25000,
          streamsCount: 50000,
          streamsPerListener: 2,
        },
      ];

      const res = calculateSpotifyFanStudyMetrics(segments);
      assert.strictEqual(res.totalListeners, 30000);
      assert.strictEqual(res.totalStreams, 100000);
      assert.strictEqual(res.superListenersPct, 5.0);
      assert.strictEqual(res.superListenersStreamShare, 50.0);
    });
  });
});
