/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  parseCsvRows,
  parseCurrency,
  parseDistributorCsv,
  aggregateRevenueSummary,
  generateSampleDistroKidCsv,
  exportSummaryToCsv,
} from './csvRoyaltyParser';

describe('csvRoyaltyParser', () => {
  describe('parseCsvRows', () => {
    it('splits standard comma-separated lines', () => {
      const csv = 'col1,col2,col3\nval1,val2,val3';
      const rows = parseCsvRows(csv);
      assert.strictEqual(rows.length, 2);
      assert.deepStrictEqual(rows[0], ['col1', 'col2', 'col3']);
      assert.deepStrictEqual(rows[1], ['val1', 'val2', 'val3']);
    });

    it('correctly handles values containing quotes and commas', () => {
      const csv = 'Title,Artist,Notes\n"Koplo, Cyberpunk","DJ Sunda, Byte","Special ""VIP"" Mix"';
      const rows = parseCsvRows(csv);
      assert.strictEqual(rows.length, 2);
      assert.strictEqual(rows[1][0], 'Koplo, Cyberpunk');
      assert.strictEqual(rows[1][1], 'DJ Sunda, Byte');
      assert.strictEqual(rows[1][2], 'Special "VIP" Mix');
    });

    it('handles empty input gracefully', () => {
      const rows = parseCsvRows('');
      assert.strictEqual(rows.length, 0);
    });
  });

  describe('parseCurrency', () => {
    it('parses formatted dollar amounts to numeric float', () => {
      assert.strictEqual(parseCurrency('$1,245.89'), 1245.89);
      assert.strictEqual(parseCurrency('0.0039'), 0.0039);
      assert.strictEqual(parseCurrency('$0.00'), 0);
      assert.strictEqual(parseCurrency(123.45), 123.45);
    });

    it('returns zero for invalid inputs', () => {
      assert.strictEqual(parseCurrency(null), 0);
      assert.strictEqual(parseCurrency(undefined), 0);
      assert.strictEqual(parseCurrency('N/A'), 0);
    });
  });

  describe('parseDistributorCsv', () => {
    it('parses standard DistroKid royalty statement rows', () => {
      const rawCsv = `Sale Month,Store,Artist,Title,ISRC,Quantity,Royalty Type,Country of Sale,Earnings (USD)
2026-03,Spotify,DJ Sunda Byte,Koplo Cyberpunk,ID-MOS-26-00101,1500,Streaming,ID,$5.8500
2026-03,Apple Music,Ratna Cyberita,Kendang Trap,ID-MOS-26-00102,800,Streaming,US,$5.2000`;

      const result = parseDistributorCsv(rawCsv);
      assert.strictEqual(result.length, 2);
      assert.strictEqual(result[0].artist, 'DJ Sunda Byte');
      assert.strictEqual(result[0].quantity, 1500);
      assert.strictEqual(result[0].grossAmount, 5.85);
      assert.strictEqual(result[0].isrc, 'ID-MOS-26-00101');
      assert.strictEqual(result[1].store, 'Apple Music');
      assert.strictEqual(result[1].country, 'US');
    });

    it('calculates custom distributor fee deduction when configured', () => {
      const rawCsv = `Sale Month,Store,Artist,Title,ISRC,Quantity,Earnings (USD)
2026-03,Spotify,DJ Sunda Byte,Koplo Cyberpunk,ID-MOS-26-00101,1000,10.00`;

      const result = parseDistributorCsv(rawCsv, { defaultDistroFeePct: 15 });
      assert.strictEqual(result.length, 1);
      assert.strictEqual(result[0].grossAmount, 10.0);
      assert.strictEqual(result[0].distroFee, 1.5);
      assert.strictEqual(result[0].netRoyalty, 8.5);
    });
  });

  describe('aggregateRevenueSummary', () => {
    it('computes totals, splits, and per-stream rate correctly', () => {
      const rows = [
        {
          saleMonth: '2026-03',
          store: 'Spotify',
          artist: 'DJ Sunda Byte',
          title: 'Koplo Cyberpunk',
          isrc: 'ID-MOS-26-00101',
          quantity: 2000,
          royaltyType: 'Streaming',
          country: 'ID',
          grossAmount: 10.0,
          distroFee: 0,
          netRoyalty: 10.0,
        },
        {
          saleMonth: '2026-03',
          store: 'Apple Music',
          artist: 'DJ Sunda Byte',
          title: 'Koplo Cyberpunk',
          isrc: 'ID-MOS-26-00101',
          quantity: 1000,
          royaltyType: 'Streaming',
          country: 'US',
          grossAmount: 8.0,
          distroFee: 0,
          netRoyalty: 8.0,
        },
      ];

      // 70% label / 30% artist split
      const summary = aggregateRevenueSummary(rows, 0.7, { 'DJ Sunda Byte': 100.0 });

      assert.strictEqual(summary.totalGross, 18.0);
      assert.strictEqual(summary.totalNet, 18.0);
      assert.strictEqual(summary.totalStreams, 3000);
      assert.strictEqual(summary.blendedPerStreamRate, 0.006); // 18 / 3000
      assert.strictEqual(summary.labelShareAmount, 12.6); // 70% of 18
      assert.strictEqual(summary.artistShareAmount, 5.4); // 30% of 18

      // Recoupment check
      assert.strictEqual(summary.artistRecoupments.length, 1);
      const recoupment = summary.artistRecoupments[0];
      assert.strictEqual(recoupment.advanceAmount, 100.0);
      assert.strictEqual(recoupment.accumulatedEarnings, 5.4);
      assert.strictEqual(recoupment.recoupedAmount, 5.4);
      assert.strictEqual(recoupment.remainingAdvance, 94.6);
      assert.strictEqual(recoupment.isRecouped, false);
    });

    it('identifies fully recouped advances correctly', () => {
      const rows = [
        {
          saleMonth: '2026-03',
          store: 'Spotify',
          artist: 'Ratna Cyberita',
          title: 'Hit Track',
          isrc: 'ID-MOS-26-00999',
          quantity: 100000,
          royaltyType: 'Streaming',
          country: 'ID',
          grossAmount: 1000.0,
          distroFee: 0,
          netRoyalty: 1000.0,
        },
      ];

      // 50% split with 300.0 advance
      const summary = aggregateRevenueSummary(rows, 0.5, { 'Ratna Cyberita': 300.0 });
      const recoupment = summary.artistRecoupments[0];
      assert.strictEqual(recoupment.accumulatedEarnings, 500.0);
      assert.strictEqual(recoupment.recoupedAmount, 300.0);
      assert.strictEqual(recoupment.remainingAdvance, 0);
      assert.strictEqual(recoupment.isRecouped, true);
    });
  });

  describe('generateSampleDistroKidCsv', () => {
    it('produces a multi-row valid CSV matching catalog items', () => {
      const csv = generateSampleDistroKidCsv();
      const parsed = parseDistributorCsv(csv);
      assert.ok(parsed.length > 100, 'Generates realistic volume of statements');
      assert.ok(parsed.some((r) => r.isrc === 'ID-MOS-26-00101'));
      assert.ok(parsed.some((r) => r.store === 'Spotify'));
      assert.ok(parsed.some((r) => r.store === 'Apple Music'));
    });
  });

  describe('exportSummaryToCsv', () => {
    it('formats summary lines into valid export string', () => {
      const rawCsv = generateSampleDistroKidCsv();
      const rows = parseDistributorCsv(rawCsv);
      const summary = aggregateRevenueSummary(rows);
      const exportText = exportSummaryToCsv(summary);

      assert.ok(exportText.includes('MUSIC OS - REVENUE INTELLIGENCE FINANCIAL EXPORT'));
      assert.ok(exportText.includes('Total Gross Earnings (USD)'));
      assert.ok(exportText.includes('--- TOP TRACK EARNINGS ---'));
      assert.ok(exportText.includes('--- DSP MARKET SHARE ---'));
    });
  });
});
