import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  validateArtworkSpecs,
  validateAlbumDistribution,
} from './distributionValidator.ts';

describe('distributionValidator', () => {
  describe('validateArtworkSpecs', () => {
    it('accepts valid 3000x3000px square JPEG artwork', () => {
      const result = validateArtworkSpecs(3000, 3000, 'image/jpeg', 4 * 1024 * 1024);
      assert.strictEqual(result.isValid, true);
      assert.strictEqual(result.errors.length, 0);
      assert.strictEqual(result.aspectRatio, '3000:3000');
    });

    it('rejects non-square aspect ratio', () => {
      const result = validateArtworkSpecs(3000, 2000, 'image/png');
      assert.strictEqual(result.isValid, false);
      assert.ok(result.errors.some((e) => e.includes('perfect square')));
    });

    it('flags resolution below distributor minimum 1400x1400px as an error', () => {
      const result = validateArtworkSpecs(1000, 1000, 'image/jpeg');
      assert.strictEqual(result.isValid, false);
      assert.ok(result.errors.some((e) => e.includes('below minimum distributor threshold')));
    });

    it('issues a warning when between 1400px and 2999px', () => {
      const result = validateArtworkSpecs(2000, 2000, 'image/png');
      assert.strictEqual(result.isValid, true);
      assert.ok(result.warnings.some((w) => w.includes('3000x3000px')));
    });

    it('rejects unsupported image format', () => {
      const result = validateArtworkSpecs(3000, 3000, 'image/gif');
      assert.strictEqual(result.isValid, false);
      assert.ok(result.errors.some((e) => e.includes('Unsupported image format')));
    });
  });

  describe('validateAlbumDistribution', () => {
    it('passes full check when all required criteria are met with 14+ days lead time', () => {
      const futureDate = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const summary = validateAlbumDistribution({
        albumTitle: 'Midnight Drive Hits',
        primaryArtist: 'Maya Thorne',
        genre: 'Modern Pop',
        trackCount: 10,
        hasArtwork: true,
        scheduledReleaseDate: futureDate,
        explicitRating: 'none',
        copyrightNotice: '(P) 2026 Aura Music Group',
      });

      assert.strictEqual(summary.canSubmit, true);
      assert.strictEqual(summary.passedCount, 5);
      assert.ok(summary.generatedUpc.startsWith('840'));
      assert.ok(summary.leadTimeDays >= 14);
    });

    it('blocks submission when artwork is missing', () => {
      const futureDate = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const summary = validateAlbumDistribution({
        albumTitle: 'Neon Waves',
        primaryArtist: 'The Neon Echo',
        genre: 'Alternative Rock',
        trackCount: 10,
        hasArtwork: false,
        scheduledReleaseDate: futureDate,
        explicitRating: 'none',
      });

      assert.strictEqual(summary.canSubmit, false);
      const artItem = summary.items.find((i) => i.id === 'chk-art');
      assert.strictEqual(artItem?.passed, false);
    });

    it('fails schedule check if release date is in the past or under 3 days', () => {
      const tomorrow = new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const summary = validateAlbumDistribution({
        albumTitle: 'Rushed Release',
        primaryArtist: 'Dewi Kencana',
        genre: 'Dangdut Modern',
        trackCount: 10,
        hasArtwork: true,
        scheduledReleaseDate: tomorrow,
        explicitRating: 'none',
      });

      assert.strictEqual(summary.canSubmit, false);
      const schedItem = summary.items.find((i) => i.id === 'chk-sched');
      assert.strictEqual(schedItem?.passed, false);
    });
  });
});
