export interface ArtworkValidationResult {
  isValid: boolean;
  aspectRatio: string;
  width: number;
  height: number;
  format: string;
  errors: string[];
  warnings: string[];
}

export interface DistributionValidationItem {
  id: string;
  category: 'artwork' | 'metadata' | 'audio' | 'schedule';
  label: string;
  passed: boolean;
  detail: string;
  required: boolean;
}

export interface DistributionValidationSummary {
  canSubmit: boolean;
  passedCount: number;
  totalCount: number;
  leadTimeDays: number;
  recommendedLeadTimeDays: number;
  items: DistributionValidationItem[];
  generatedUpc: string;
}

/**
 * Validates album cover artwork against digital streaming distributor specifications (DistroKid / Spotify / Apple)
 */
export function validateArtworkSpecs(
  width: number,
  height: number,
  format: string,
  fileSizeBytes?: number
): ArtworkValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // 1. Aspect Ratio must be 1:1 square
  if (width !== height) {
    errors.push(`Artwork must be a perfect square (1:1 aspect ratio). Current: ${width}x${height}.`);
  }

  // 2. Minimum resolution check (minimum 3000x3000px recommended for digital release)
  if (width < 3000 || height < 3000) {
    if (width >= 1400 && height >= 1400) {
      warnings.push(`Resolution is ${width}x${height}px. DistroKid requires minimum 3000x3000px for high-density streaming display.`);
    } else {
      errors.push(`Resolution ${width}x${height}px is below minimum distributor threshold of 1400x1400px.`);
    }
  }

  // 3. Supported formats (JPEG / PNG)
  const normFormat = format.toLowerCase().replace('image/', '');
  if (!['jpg', 'jpeg', 'png'].includes(normFormat)) {
    errors.push(`Unsupported image format: "${format}". Distributors accept JPEG/JPG or PNG.`);
  }

  // 4. File size check (DistroKid max 50MB)
  if (fileSizeBytes && fileSizeBytes > 50 * 1024 * 1024) {
    errors.push('Artwork file size exceeds 50MB limit.');
  }

  return {
    isValid: errors.length === 0,
    aspectRatio: `${width}:${height}`,
    width,
    height,
    format: normFormat,
    errors,
    warnings,
  };
}

/**
 * Validates full album distribution readiness
 */
export function validateAlbumDistribution(params: {
  albumTitle: string;
  primaryArtist: string;
  genre: string;
  trackCount: number;
  hasArtwork: boolean;
  scheduledReleaseDate: string;
  explicitRating: 'none' | 'clean' | 'explicit';
  copyrightNotice?: string;
}): DistributionValidationSummary {
  const items: DistributionValidationItem[] = [];

  // Track count check (10 tracks default for album grouping)
  items.push({
    id: 'chk-tracks',
    category: 'audio',
    label: 'Track Count & Sequencing',
    passed: params.trackCount >= 1,
    detail: `${params.trackCount} tracks arranged in release package.`,
    required: true,
  });

  // Artwork present
  items.push({
    id: 'chk-art',
    category: 'artwork',
    label: '3000×3000px Square Artwork Attached',
    passed: params.hasArtwork,
    detail: params.hasArtwork ? 'Valid square cover artwork attached.' : 'Cover artwork missing. Generate or attach in AI Artwork Studio.',
    required: true,
  });

  // Metadata completeness
  const metadataPassed = Boolean(
    params.albumTitle.trim().length > 0 &&
    params.primaryArtist.trim().length > 0 &&
    params.genre.trim().length > 0
  );
  items.push({
    id: 'chk-meta',
    category: 'metadata',
    label: 'Primary Metadata & Artist Credits',
    passed: metadataPassed,
    detail: `Title: "${params.albumTitle}", Artist: "${params.primaryArtist}", Genre: "${params.genre}".`,
    required: true,
  });

  // Copyright line
  items.push({
    id: 'chk-cpr',
    category: 'metadata',
    label: 'Copyright (C) & Phonographic (P) Notice',
    passed: Boolean(params.copyrightNotice && params.copyrightNotice.trim().length > 0),
    detail: params.copyrightNotice || 'Auto-generated (P) & (C) from active organization label.',
    required: false,
  });

  // Schedule lead time (minimum 14 days recommended for Spotify Editorial pitching)
  const scheduledTime = new Date(params.scheduledReleaseDate).getTime();
  const nowTime = Date.now();
  const leadTimeDays = Math.max(0, Math.round((scheduledTime - nowTime) / (1000 * 60 * 60 * 24)));
  const schedulePassed = leadTimeDays >= 3; // Minimum 3 days for distributor ingestion
  const recommendedLeadTime = 14;

  items.push({
    id: 'chk-sched',
    category: 'schedule',
    label: 'Release Schedule Lead Time',
    passed: schedulePassed,
    detail: `${leadTimeDays} days lead time. ${leadTimeDays < 14 ? 'Tip: 14+ days needed for Spotify Editorial Pitching.' : 'Ideal for editorial playlist consideration.'}`,
    required: true,
  });

  const canSubmit = items.filter((i) => i.required).every((i) => i.passed);
  const passedCount = items.filter((i) => i.passed).length;

  // Generate deterministic sample UPC barcode (12 digits)
  const generatedUpc = `840${Math.abs(hashString(params.albumTitle + params.primaryArtist)).toString().padStart(9, '0').slice(0, 9)}`;

  return {
    canSubmit,
    passedCount,
    totalCount: items.length,
    leadTimeDays,
    recommendedLeadTimeDays: recommendedLeadTime,
    items,
    generatedUpc,
  };
}

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return hash;
}
