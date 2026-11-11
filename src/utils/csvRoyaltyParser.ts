/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { RoyaltyStatementRow, RevenueSummary, ArtistRecoupment } from '../types';

/**
 * Parses raw CSV text handling quotes, commas within quotes, and varying newline styles.
 */
export function parseCsvRows(csvText: string): string[][] {
  const cleanText = csvText.trim();
  if (!cleanText) return [];

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let insideQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const char = cleanText[i];
    const nextChar = cleanText[i + 1];

    if (char === '"') {
      if (insideQuotes && nextChar === '"') {
        // Escaped quote
        currentCell += '"';
        i++;
      } else {
        // Toggle quote state
        insideQuotes = !insideQuotes;
      }
    } else if (char === ',' && !insideQuotes) {
      currentRow.push(currentCell.trim());
      currentCell = '';
    } else if ((char === '\r' || char === '\n') && !insideQuotes) {
      if (char === '\r' && nextChar === '\n') {
        i++; // skip \n
      }
      currentRow.push(currentCell.trim());
      if (currentRow.some((c) => c.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += char;
    }
  }

  // Push last remaining row if any
  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    if (currentRow.some((c) => c.length > 0)) {
      rows.push(currentRow);
    }
  }

  return rows;
}

/**
 * Normalizes numeric currency or quantity string (e.g. "$1,245.89" -> 1245.89)
 */
export function parseCurrency(val: unknown): number {
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  if (!val || typeof val !== 'string') return 0;
  const clean = val.replace(/[^0-9.-]+/g, '');
  const parsed = parseFloat(clean);
  return isNaN(parsed) ? 0 : parsed;
}

/**
 * Parses distributor royalty statement rows into structured RoyaltyStatementRow objects.
 * Supports DistroKid, TuneCore, CD Baby, and custom DSP statement headers.
 */
export function parseDistributorCsv(
  csvContent: string,
  options: { defaultDistroFeePct?: number } = {}
): RoyaltyStatementRow[] {
  const rawRows = parseCsvRows(csvContent);
  if (rawRows.length < 2) return [];

  const headerRow = rawRows[0].map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
  const dataRows = rawRows.slice(1);

  // Column index resolvers
  const findIndex = (...candidates: string[]): number => {
    for (const cand of candidates) {
      const idx = headerRow.findIndex((h) => h.includes(cand));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const monthIdx = findIndex('salemonth', 'reportingmonth', 'month', 'date', 'period');
  const storeIdx = findIndex('store', 'dsp', 'platform', 'service', 'retailer');
  const artistIdx = findIndex('artist', 'performer', 'artistname');
  const titleIdx = findIndex('title', 'songtitle', 'tracktitle', 'song');
  const isrcIdx = findIndex('isrc', 'isrn', 'trackisrc');
  const qtyIdx = findIndex('quantity', 'streams', 'units', 'plays', 'count');
  const royaltyTypeIdx = findIndex('royaltytype', 'type', 'activity', 'salesdescription');
  const countryIdx = findIndex('country', 'countryofsale', 'territory', 'region');
  const earningsIdx = findIndex('earnings', 'gross', 'amount', 'usd', 'net', 'royalty');
  const feeIdx = findIndex('fee', 'distrofee', 'deduction');

  const defaultFeePct = options.defaultDistroFeePct ?? 0;

  const results: RoyaltyStatementRow[] = [];

  for (const row of dataRows) {
    if (!row || row.length === 0) continue;

    const title = titleIdx !== -1 && row[titleIdx] ? row[titleIdx] : 'Untitled Track';
    const artist = artistIdx !== -1 && row[artistIdx] ? row[artistIdx] : 'Various Artists';
    const store = storeIdx !== -1 && row[storeIdx] ? row[storeIdx] : 'Spotify';
    const isrc = isrcIdx !== -1 && row[isrcIdx] ? row[isrcIdx].toUpperCase() : 'UNKNOWN-ISRC';
    const saleMonth = monthIdx !== -1 && row[monthIdx] ? row[monthIdx] : '2026-03';
    const country = countryIdx !== -1 && row[countryIdx] ? row[countryIdx].toUpperCase().slice(0, 3) : 'GLB';
    const royaltyType = royaltyTypeIdx !== -1 && row[royaltyTypeIdx] ? row[royaltyTypeIdx] : 'Streaming';

    const rawEarnings = earningsIdx !== -1 && row[earningsIdx] ? parseCurrency(row[earningsIdx]) : 0;
    const quantity = qtyIdx !== -1 && row[qtyIdx] ? Math.round(parseCurrency(row[qtyIdx])) : 1;

    let distroFee = feeIdx !== -1 && row[feeIdx] ? parseCurrency(row[feeIdx]) : 0;
    if (distroFee === 0 && defaultFeePct > 0) {
      distroFee = rawEarnings * (defaultFeePct / 100);
    }

    const netRoyalty = Math.max(0, rawEarnings - distroFee);

    results.push({
      saleMonth,
      store,
      artist,
      title,
      isrc,
      quantity,
      royaltyType,
      country,
      grossAmount: Number(rawEarnings.toFixed(4)),
      distroFee: Number(distroFee.toFixed(4)),
      netRoyalty: Number(netRoyalty.toFixed(4)),
    });
  }

  return results;
}

/**
 * Aggregates structured statement rows into high-level business intelligence.
 */
export function aggregateRevenueSummary(
  rows: RoyaltyStatementRow[],
  masterSharePct = 0.70,
  recoupmentAdvances: Record<string, number> = {}
): RevenueSummary {
  if (rows.length === 0) {
    return {
      totalGross: 0,
      totalNet: 0,
      totalDistroFees: 0,
      totalStreams: 0,
      blendedPerStreamRate: 0,
      labelShareAmount: 0,
      artistShareAmount: 0,
      dspBreakdown: [],
      topTracks: [],
      countryBreakdown: [],
      monthlyTrend: [],
      artistRecoupments: [],
      processedRowsCount: 0,
      parsedAt: new Date().toISOString(),
    };
  }

  let totalGross = 0;
  let totalDistroFees = 0;
  let totalNet = 0;
  let totalStreams = 0;

  const dspMap = new Map<string, { gross: number; streams: number }>();
  const trackMap = new Map<string, { title: string; isrc: string; artist: string; gross: number; streams: number }>();
  const countryMap = new Map<string, { gross: number; streams: number }>();
  const monthMap = new Map<string, { gross: number; net: number; streams: number }>();
  const artistEarningsMap = new Map<string, number>();

  for (const r of rows) {
    totalGross += r.grossAmount;
    totalDistroFees += r.distroFee;
    totalNet += r.netRoyalty;
    totalStreams += r.quantity;

    // DSP Map
    const currentDsp = dspMap.get(r.store) || { gross: 0, streams: 0 };
    currentDsp.gross += r.grossAmount;
    currentDsp.streams += r.quantity;
    dspMap.set(r.store, currentDsp);

    // Track Map
    const trackKey = `${r.title}::${r.isrc}`;
    const currentTrack = trackMap.get(trackKey) || {
      title: r.title,
      isrc: r.isrc,
      artist: r.artist,
      gross: 0,
      streams: 0,
    };
    currentTrack.gross += r.grossAmount;
    currentTrack.streams += r.quantity;
    trackMap.set(trackKey, currentTrack);

    // Country Map
    const currentCountry = countryMap.get(r.country) || { gross: 0, streams: 0 };
    currentCountry.gross += r.grossAmount;
    currentCountry.streams += r.quantity;
    countryMap.set(r.country, currentCountry);

    // Month Map
    const currentMonth = monthMap.get(r.saleMonth) || { gross: 0, net: 0, streams: 0 };
    currentMonth.gross += r.grossAmount;
    currentMonth.net += r.netRoyalty;
    currentMonth.streams += r.quantity;
    monthMap.set(r.saleMonth, currentMonth);

    // Artist Share calculation
    const currentArtistEarn = artistEarningsMap.get(r.artist) || 0;
    artistEarningsMap.set(r.artist, currentArtistEarn + r.netRoyalty);
  }

  const labelShareAmount = totalNet * masterSharePct;
  const artistShareAmount = totalNet * (1 - masterSharePct);
  const blendedPerStreamRate = totalStreams > 0 ? totalGross / totalStreams : 0;

  // DSP Breakdown formatted
  const dspBreakdown = Array.from(dspMap.entries())
    .map(([dsp, val]) => ({
      dsp,
      gross: Number(val.gross.toFixed(2)),
      streams: val.streams,
      percentage: totalGross > 0 ? Number(((val.gross / totalGross) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.gross - a.gross);

  // Top Tracks formatted
  const topTracks = Array.from(trackMap.values())
    .map((t) => ({
      ...t,
      gross: Number(t.gross.toFixed(2)),
    }))
    .sort((a, b) => b.gross - a.gross)
    .slice(0, 15);

  // Country Breakdown formatted
  const countryBreakdown = Array.from(countryMap.entries())
    .map(([country, val]) => ({
      country,
      gross: Number(val.gross.toFixed(2)),
      streams: val.streams,
      percentage: totalGross > 0 ? Number(((val.gross / totalGross) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.gross - a.gross)
    .slice(0, 10);

  // Monthly Trend formatted (chronological)
  const monthlyTrend = Array.from(monthMap.entries())
    .map(([month, val]) => ({
      month,
      gross: Number(val.gross.toFixed(2)),
      net: Number(val.net.toFixed(2)),
      streams: val.streams,
    }))
    .sort((a, b) => a.month.localeCompare(b.month));

  // Recoupment Advances calculation
  const artistRecoupments: ArtistRecoupment[] = Array.from(artistEarningsMap.entries()).map(
    ([artistName, netEarnings]) => {
      const artistShare = netEarnings * (1 - masterSharePct);
      const advanceAmount = recoupmentAdvances[artistName] ?? 500.0; // default initial demo advance
      const recoupedAmount = Math.min(advanceAmount, artistShare);
      const remainingAdvance = Math.max(0, advanceAmount - recoupedAmount);

      return {
        artistId: `art-${artistName.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
        artistName,
        advanceAmount: Number(advanceAmount.toFixed(2)),
        accumulatedEarnings: Number(artistShare.toFixed(2)),
        recoupedAmount: Number(recoupedAmount.toFixed(2)),
        remainingAdvance: Number(remainingAdvance.toFixed(2)),
        isRecouped: remainingAdvance === 0,
      };
    }
  );

  return {
    totalGross: Number(totalGross.toFixed(2)),
    totalNet: Number(totalNet.toFixed(2)),
    totalDistroFees: Number(totalDistroFees.toFixed(2)),
    totalStreams,
    blendedPerStreamRate: Number(blendedPerStreamRate.toFixed(6)),
    labelShareAmount: Number(labelShareAmount.toFixed(2)),
    artistShareAmount: Number(artistShareAmount.toFixed(2)),
    dspBreakdown,
    topTracks,
    countryBreakdown,
    monthlyTrend,
    artistRecoupments,
    processedRowsCount: rows.length,
    parsedAt: new Date().toISOString(),
  };
}

/**
 * Generates an authentic sample DistroKid CSV statement covering our catalog tracks
 * across DSPs and global territories for rapid demonstration.
 */
export function generateSampleDistroKidCsv(): string {
  const headers = [
    'Sale Month',
    'Store',
    'Artist',
    'Title',
    'ISRC',
    'Quantity',
    'Royalty Type',
    'Country of Sale',
    'Earnings (USD)',
  ];

  const catalog = [
    { artist: 'DJ Sunda Byte', title: 'Koplo Cyberpunk 2077', isrc: 'ID-MOS-26-00101', baseRate: 0.0039 },
    { artist: 'DJ Sunda Byte', title: 'Sunda Glitch Wave', isrc: 'ID-MOS-26-00102', baseRate: 0.0037 },
    { artist: 'Ratna Cyberita', title: 'Kendang Trap Revolution', isrc: 'ID-MOS-26-00103', baseRate: 0.0041 },
    { artist: 'Ratna Cyberita', title: 'Gamelan Neo Bass', isrc: 'ID-MOS-26-00104', baseRate: 0.0038 },
    { artist: 'Arya Kendang Synth', title: 'Jakarta Midnight Pulse', isrc: 'ID-MOS-26-00105', baseRate: 0.0042 },
    { artist: 'Arya Kendang Synth', title: 'Pantura Neon Lights', isrc: 'ID-MOS-26-00106', baseRate: 0.0036 },
    { artist: 'Sari Angklung Future', title: 'Borneo Digital Echo', isrc: 'ID-MOS-26-00107', baseRate: 0.0040 },
    { artist: 'Sari Angklung Future', title: 'Java Sunset Ambient', isrc: 'ID-MOS-26-00108', baseRate: 0.0035 },
    { artist: 'Bagus Suling Hyper', title: 'Bandung Cyber Club', isrc: 'ID-MOS-26-00109', baseRate: 0.0039 },
    { artist: 'Bagus Suling Hyper', title: 'Nusantara Bass Drop', isrc: 'ID-MOS-26-00110', baseRate: 0.0043 },
  ];

  const stores = [
    { name: 'Spotify', share: 0.52, multiplier: 1.0 },
    { name: 'Apple Music', share: 0.22, multiplier: 1.8 },
    { name: 'YouTube Content ID', share: 0.14, multiplier: 0.55 },
    { name: 'TikTok', share: 0.08, multiplier: 0.4 },
    { name: 'Amazon Music', share: 0.04, multiplier: 1.1 },
  ];

  const months = ['2025-10', '2025-11', '2025-12', '2026-01', '2026-02', '2026-03'];
  const countries = ['ID', 'MY', 'US', 'SG', 'PH', 'BR', 'GB'];

  const rows: string[] = [headers.join(',')];

  for (const month of months) {
    for (const track of catalog) {
      for (const store of stores) {
        // Generate stream quantity proportional to popularity
        const country = countries[Math.floor(Math.random() * countries.length)];
        const baseQty = Math.floor(450 * store.share * (month.endsWith('03') ? 2.5 : 1.2));
        const quantity = Math.max(12, baseQty + Math.floor(Math.random() * 80));
        const effectiveRate = track.baseRate * store.multiplier;
        const earnings = Number((quantity * effectiveRate).toFixed(4));
        const royaltyType = store.name === 'TikTok' ? 'Micro-sync Creation' : store.name.includes('YouTube') ? 'Content ID Ad Monetization' : 'Subscription Streaming';

        // Include title with quotes to test parser quote escaping
        rows.push([
          month,
          `"${store.name}"`,
          `"${track.artist}"`,
          `"${track.title}"`,
          track.isrc,
          quantity.toString(),
          `"${royaltyType}"`,
          country,
          `$${earnings.toFixed(4)}`,
        ].join(','));
      }
    }
  }

  return rows.join('\n');
}

/**
 * Formats a clean CSV financial export from a calculated summary.
 */
export function exportSummaryToCsv(summary: RevenueSummary): string {
  const lines: string[] = [];
  lines.push('MUSIC OS - REVENUE INTELLIGENCE FINANCIAL EXPORT');
  lines.push(`Generated: ${new Date().toISOString()}`);
  lines.push(`Total Gross Earnings (USD),${summary.totalGross}`);
  lines.push(`Total Net Label Royalties (USD),${summary.totalNet}`);
  lines.push(`Total Distributor Fees (USD),${summary.totalDistroFees}`);
  lines.push(`Total Quantified Streams,${summary.totalStreams}`);
  lines.push(`Blended Per-Stream Rate,$${summary.blendedPerStreamRate.toFixed(6)}`);
  lines.push(`Label Net Share,$${summary.labelShareAmount.toFixed(2)}`);
  lines.push(`Artist Share Payable,$${summary.artistShareAmount.toFixed(2)}`);
  lines.push('');
  lines.push('--- TOP TRACK EARNINGS ---');
  lines.push('Title,ISRC,Artist,Gross (USD),Streams');
  for (const t of summary.topTracks) {
    lines.push(`"${t.title}",${t.isrc},"${t.artist}",${t.gross},${t.streams}`);
  }
  lines.push('');
  lines.push('--- DSP MARKET SHARE ---');
  lines.push('DSP,Gross (USD),Streams,Percentage (%)');
  for (const d of summary.dspBreakdown) {
    lines.push(`"${d.dsp}",${d.gross},${d.streams},${d.percentage}%`);
  }
  lines.push('');
  lines.push('--- ARTIST RECOUPMENT BALANCES ---');
  lines.push('Artist,Initial Advance (USD),Accumulated Earnings (USD),Recouped (USD),Remaining Advance (USD),Status');
  for (const a of summary.artistRecoupments) {
    lines.push(`"${a.artistName}",${a.advanceAmount},${a.accumulatedEarnings},${a.recoupedAmount},${a.remainingAdvance},${a.isRecouped ? 'RECOUPED' : 'UNRECOUPED'}`);
  }

  return lines.join('\n');
}
