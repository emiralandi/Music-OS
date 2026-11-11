import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateViralPotentialScore,
  getEligibleAlbumSongs,
  batchSongsForAlbum,
  formatDuration,
  formatMetric,
} from './musicCalculations';
import { Song } from '../types';

test('calculateViralPotentialScore computes weighted average correctly', () => {
  const result = calculateViralPotentialScore({
    streamingGrowthPct: 90,
    engagementRatePct: 12,
    listenerGrowthPct: 80,
    playlistAdditions: 50,
    saveRatePct: 15,
    shortFormViews: 100000,
    growthConsistencyScore: 95,
  });

  assert.equal(result.confidencePct, 100);
  assert.ok(result.score >= 90, `Expected score >= 90, got ${result.score}`);
  assert.equal(result.grade, 'A+');
});

test('calculateViralPotentialScore handles missing metrics proportionally without zeroing out', () => {
  const result = calculateViralPotentialScore({
    streamingGrowthPct: 80,
    // other 6 metrics omitted
  });

  assert.equal(result.score, 80);
  assert.equal(result.confidencePct, Math.round((1 / 7) * 100));
  assert.equal(result.breakdown.availableMetricsCount, 1);
});

test('getEligibleAlbumSongs filters approved and unassigned songs only', () => {
  const dummySongs: Song[] = [
    {
      id: 's1',
      title: 'Track 1',
      artistId: 'art-1',
      artistName: 'Luna',
      genreId: 'gen-pop',
      genreName: 'Pop',
      organizationId: 'org-1',
      durationSeconds: 180,
      language: 'en',
      productionDate: '2026-10-01',
      productionStatus: 'APPROVED',
      distributionStatus: 'NOT_QUEUED',
      createdAt: '2026-10-01',
      updatedAt: '2026-10-01',
    },
    {
      id: 's2',
      title: 'Track 2 (Pending)',
      artistId: 'art-1',
      artistName: 'Luna',
      genreId: 'gen-pop',
      genreName: 'Pop',
      organizationId: 'org-1',
      durationSeconds: 195,
      language: 'en',
      productionDate: '2026-10-02',
      productionStatus: 'PENDING_REVIEW', // Not approved
      distributionStatus: 'NOT_QUEUED',
      createdAt: '2026-10-02',
      updatedAt: '2026-10-02',
    },
    {
      id: 's3',
      title: 'Track 3 (Already in album)',
      artistId: 'art-1',
      artistName: 'Luna',
      genreId: 'gen-pop',
      genreName: 'Pop',
      organizationId: 'org-1',
      albumId: 'alb-99', // already assigned
      durationSeconds: 210,
      language: 'en',
      productionDate: '2026-10-03',
      productionStatus: 'APPROVED',
      distributionStatus: 'NOT_QUEUED',
      createdAt: '2026-10-03',
      updatedAt: '2026-10-03',
    },
    {
      id: 's4',
      title: 'Track 4',
      artistId: 'art-1',
      artistName: 'Luna',
      genreId: 'gen-pop',
      genreName: 'Pop',
      organizationId: 'org-1',
      durationSeconds: 200,
      language: 'en',
      productionDate: '2026-10-04',
      productionStatus: 'APPROVED',
      distributionStatus: 'NOT_QUEUED',
      createdAt: '2026-10-04',
      updatedAt: '2026-10-04',
    },
  ];

  const eligible = getEligibleAlbumSongs(dummySongs, {
    organizationId: 'org-1',
    artistId: 'art-1',
    genreId: 'gen-pop',
  });

  assert.equal(eligible.length, 2);
  assert.equal(eligible[0].id, 's1');
  assert.equal(eligible[1].id, 's4');
});

test('batchSongsForAlbum groups into 10 songs by default', () => {
  const songs: Song[] = Array.from({ length: 24 }).map((_, idx) => ({
    id: `song-${idx + 1}`,
    title: `Song ${idx + 1}`,
    artistId: 'art-1',
    artistName: 'Luna',
    genreId: 'gen-pop',
    genreName: 'Pop',
    organizationId: 'org-1',
    durationSeconds: 180,
    language: 'en',
    productionDate: '2026-10-01',
    productionStatus: 'APPROVED',
    distributionStatus: 'NOT_QUEUED',
    createdAt: '2026-10-01',
    updatedAt: '2026-10-01',
  }));

  const { batches, remainder } = batchSongsForAlbum(songs, 10);
  assert.equal(batches.length, 2);
  assert.equal(batches[0].length, 10);
  assert.equal(batches[1].length, 10);
  assert.equal(remainder.length, 4);
});

test('formatDuration formats seconds to MM:SS', () => {
  assert.equal(formatDuration(0), '0:00');
  assert.equal(formatDuration(65), '1:05');
  assert.equal(formatDuration(214), '3:34');
});

test('formatMetric formats thousands and millions properly', () => {
  assert.equal(formatMetric(450), '450');
  assert.equal(formatMetric(45200), '45.2K');
  assert.equal(formatMetric(1400000), '1.4M');
});
