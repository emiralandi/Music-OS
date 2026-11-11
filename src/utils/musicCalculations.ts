import { Song } from '../types';

export interface ViralScoreWeights {
  streamingGrowth: number;      // 0.25 default
  engagementRate: number;       // 0.15 default
  listenerGrowth: number;       // 0.15 default
  playlistAdditions: number;    // 0.10 default
  saveRate: number;             // 0.10 default
  shortFormPerformance: number; // 0.15 default
  growthConsistency: number;    // 0.10 default
}

export const DEFAULT_VIRAL_WEIGHTS: ViralScoreWeights = {
  streamingGrowth: 0.25,
  engagementRate: 0.15,
  listenerGrowth: 0.15,
  playlistAdditions: 0.10,
  saveRate: 0.10,
  shortFormPerformance: 0.15,
  growthConsistency: 0.10,
};

export interface SongMetricsInput {
  streamingGrowthPct?: number;       // e.g. 45% -> 45
  engagementRatePct?: number;        // e.g. 8.2% -> 8.2
  listenerGrowthPct?: number;        // e.g. 30% -> 30
  playlistAdditions?: number;        // e.g. 15
  saveRatePct?: number;              // e.g. 12% -> 12
  shortFormViews?: number;           // e.g. 50000
  growthConsistencyScore?: number;   // 0-100
}

export interface ViralScoreResult {
  score: number;
  confidencePct: number;
  grade: 'A+' | 'A' | 'B' | 'C' | 'D';
  breakdown: {
    availableMetricsCount: number;
    totalMetricsCount: number;
  };
}

/**
 * Calculates AI Viral Potential Score (0-100) handling missing metrics proportionally
 */
export function calculateViralPotentialScore(
  metrics: SongMetricsInput,
  weights: ViralScoreWeights = DEFAULT_VIRAL_WEIGHTS
): ViralScoreResult {
  let weightedSum = 0;
  let activeWeightSum = 0;
  let availableCount = 0;
  const totalMetrics = 7;

  // 1. Streaming Growth (0 - 100% maps to 0 - 100 pts)
  if (metrics.streamingGrowthPct !== undefined && metrics.streamingGrowthPct !== null) {
    const norm = Math.min(100, Math.max(0, metrics.streamingGrowthPct));
    weightedSum += norm * weights.streamingGrowth;
    activeWeightSum += weights.streamingGrowth;
    availableCount++;
  }

  // 2. Engagement Rate (e.g. 10% is exceptional for music, 12% maps to 100)
  if (metrics.engagementRatePct !== undefined && metrics.engagementRatePct !== null) {
    const norm = Math.min(100, Math.max(0, (metrics.engagementRatePct / 12) * 100));
    weightedSum += norm * weights.engagementRate;
    activeWeightSum += weights.engagementRate;
    availableCount++;
  }

  // 3. Listener Growth (0 - 80% maps to 0 - 100)
  if (metrics.listenerGrowthPct !== undefined && metrics.listenerGrowthPct !== null) {
    const norm = Math.min(100, Math.max(0, (metrics.listenerGrowthPct / 80) * 100));
    weightedSum += norm * weights.listenerGrowth;
    activeWeightSum += weights.listenerGrowth;
    availableCount++;
  }

  // 4. Playlist Additions (50 additions = 100 pts)
  if (metrics.playlistAdditions !== undefined && metrics.playlistAdditions !== null) {
    const norm = Math.min(100, Math.max(0, (metrics.playlistAdditions / 50) * 100));
    weightedSum += norm * weights.playlistAdditions;
    activeWeightSum += weights.playlistAdditions;
    availableCount++;
  }

  // 5. Save Rate (15% saves is top tier = 100)
  if (metrics.saveRatePct !== undefined && metrics.saveRatePct !== null) {
    const norm = Math.min(100, Math.max(0, (metrics.saveRatePct / 15) * 100));
    weightedSum += norm * weights.saveRate;
    activeWeightSum += weights.saveRate;
    availableCount++;
  }

  // 6. Short-Form Performance (100k views = 100 pts)
  if (metrics.shortFormViews !== undefined && metrics.shortFormViews !== null) {
    const norm = Math.min(100, Math.max(0, (metrics.shortFormViews / 100000) * 100));
    weightedSum += norm * weights.shortFormPerformance;
    activeWeightSum += weights.shortFormPerformance;
    availableCount++;
  }

  // 7. Growth Consistency (0 - 100)
  if (metrics.growthConsistencyScore !== undefined && metrics.growthConsistencyScore !== null) {
    const norm = Math.min(100, Math.max(0, metrics.growthConsistencyScore));
    weightedSum += norm * weights.growthConsistency;
    activeWeightSum += weights.growthConsistency;
    availableCount++;
  }

  // Proportional reweighting if some metrics are missing
  const finalScore = activeWeightSum > 0 ? Math.round(weightedSum / activeWeightSum) : 50;
  const confidencePct = Math.round((availableCount / totalMetrics) * 100);

  let grade: 'A+' | 'A' | 'B' | 'C' | 'D' = 'C';
  if (finalScore >= 85) grade = 'A+';
  else if (finalScore >= 75) grade = 'A';
  else if (finalScore >= 60) grade = 'B';
  else if (finalScore >= 40) grade = 'C';
  else grade = 'D';

  return {
    score: finalScore,
    confidencePct,
    grade,
    breakdown: {
      availableMetricsCount: availableCount,
      totalMetricsCount: totalMetrics,
    },
  };
}

/**
 * Filter songs eligible for album grouping:
 * Approved status, matching organization, artist, genre, and not already assigned to an album.
 */
export function getEligibleAlbumSongs(
  songs: Song[],
  filters: {
    organizationId: string;
    artistId?: string;
    genreId?: string;
  }
): Song[] {
  return songs.filter((s) => {
    if (s.organizationId !== filters.organizationId) return false;
    if (s.productionStatus !== 'APPROVED') return false;
    if (s.albumId && s.albumId.trim().length > 0) return false;
    if (filters.artistId && s.artistId !== filters.artistId) return false;
    if (filters.genreId && s.genreId !== filters.genreId) return false;
    return true;
  });
}

/**
 * Batch eligible songs into groups of specified track count (default 10)
 */
export function batchSongsForAlbum(
  eligibleSongs: Song[],
  batchSize: number = 10
): { batches: Song[][]; remainder: Song[] } {
  const batches: Song[][] = [];
  let i = 0;
  while (i + batchSize <= eligibleSongs.length) {
    batches.push(eligibleSongs.slice(i, i + batchSize));
    i += batchSize;
  }
  const remainder = eligibleSongs.slice(i);
  return { batches, remainder };
}

/**
 * Formats seconds into MM:SS
 */
export function formatDuration(seconds: number): string {
  if (!seconds || isNaN(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

/**
 * Formats numbers into human readable metric strings (e.g. 1.2M, 45K)
 */
export function formatMetric(val: number | undefined | null): string {
  if (val === undefined || val === null) return '0';
  if (val >= 1000000) return (val / 1000000).toFixed(1) + 'M';
  if (val >= 1000) return (val / 1000).toFixed(1) + 'K';
  return val.toLocaleString();
}
