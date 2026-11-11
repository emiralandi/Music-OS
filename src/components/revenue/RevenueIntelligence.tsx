/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  DollarSign,
  TrendingUp,
  FileSpreadsheet,
  Upload,
  Download,
  CheckCircle2,
  AlertCircle,
  Percent,
  Music2,
  Layers,
  ArrowUpRight,
  ShieldCheck,
  Search,
  Filter,
  RefreshCw,
  Sparkles,
  Sliders,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  parseDistributorCsv,
  aggregateRevenueSummary,
  generateSampleDistroKidCsv,
  exportSummaryToCsv,
} from '../../utils/csvRoyaltyParser';
import { RoyaltyStatementRow, RevenueSummary } from '../../types';

export const RevenueIntelligence: React.FC = () => {
  const { showToast, triggerAutomationWebhook } = useApp();

  const [rawCsvText, setRawCsvText] = useState<string>('');
  const [parsedRows, setParsedRows] = useState<RoyaltyStatementRow[]>([]);
  const [masterSharePct, setMasterSharePct] = useState<number>(70); // 70% label / 30% artist
  const [distroFeePct, setDistroFeePct] = useState<number>(0); // 0% DistroKid
  const [isParsing, setIsParsing] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDspFilter, setSelectedDspFilter] = useState<string>('ALL');
  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'info' | 'error'; text: string } | null>(null);

  // Recoupment advances map for our artists
  const initialAdvances: Record<string, number> = useMemo(() => ({
    'DJ Sunda Byte': 450.0,
    'Ratna Cyberita': 600.0,
    'Arya Kendang Synth': 350.0,
    'Sari Angklung Future': 300.0,
    'Bagus Suling Hyper': 250.0,
  }), []);

  // Compute aggregated summary based on parsed rows and current split settings
  const summary: RevenueSummary = useMemo(() => {
    return aggregateRevenueSummary(parsedRows, masterSharePct / 100, initialAdvances);
  }, [parsedRows, masterSharePct, initialAdvances]);

  // Load sample DistroKid statement on mount so the user immediately sees a rich view
  useEffect(() => {
    loadSampleStatement();
  }, []);

  const loadSampleStatement = () => {
    setIsParsing(true);
    const sampleCsv = generateSampleDistroKidCsv();
    setRawCsvText(sampleCsv);
    const rows = parseDistributorCsv(sampleCsv, { defaultDistroFeePct: distroFeePct });
    setParsedRows(rows);
    setIsParsing(false);
    setFeedbackMessage({
      type: 'success',
      text: `Loaded authentic DistroKid royalty statement with ${rows.length} rows across 6 reporting months and 5 DSPs.`,
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsParsing(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (!content) {
        setIsParsing(false);
        return;
      }
      setRawCsvText(content);
      const rows = parseDistributorCsv(content, { defaultDistroFeePct: distroFeePct });
      setParsedRows(rows);
      setIsParsing(false);
      setFeedbackMessage({
        type: 'success',
        text: `Successfully parsed ${rows.length} statement rows from "${file.name}".`,
      });

      showToast(
        `Parsed ${rows.length} rows from "${file.name}". Total Gross: $${summary.totalGross.toFixed(2)}`,
        'success'
      );

      triggerAutomationWebhook('performance.updated', `file-${file.name}`, {
        source: 'csv_upload',
        fileName: file.name,
        rowsCount: rows.length,
      });
    };
    reader.readAsText(file);
  };

  const handleExportCsv = () => {
    if (parsedRows.length === 0) return;
    const csvContent = exportSummaryToCsv(summary);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `music-os-royalty-summary-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const payload = {
      summary,
      rawRowsCount: parsedRows.length,
      exportDate: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `music-os-financial-audit-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Filtered rows for the statement viewer table
  const filteredRows = useMemo(() => {
    return parsedRows.filter((r) => {
      const matchesSearch =
        searchQuery === '' ||
        r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.artist.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.isrc.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesDsp = selectedDspFilter === 'ALL' || r.store.toLowerCase().includes(selectedDspFilter.toLowerCase());

      return matchesSearch && matchesDsp;
    });
  }, [parsedRows, searchQuery, selectedDspFilter]);

  // Unique list of DSPs for filtering
  const dspList = useMemo(() => {
    const set = new Set(parsedRows.map((r) => r.store));
    return Array.from(set);
  }, [parsedRows]);

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900/90 to-slate-950 border border-slate-800 shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <DollarSign className="w-6 h-6" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-white tracking-tight">Revenue Intelligence & Royalty Auditor</h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                  DistroKid / TuneCore CSV Engine
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Automated distributor statement ingestion, master vs publishing net splits, and unrecouped advance balances
              </p>
            </div>
          </div>
        </div>

        {/* Top Action Buttons */}
        <div className="flex items-center flex-wrap gap-2.5">
          <button
            onClick={loadSampleStatement}
            disabled={isParsing}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition active:scale-95"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            Load Sample DistroKid CSV
          </button>

          <button
            onClick={handleExportCsv}
            disabled={parsedRows.length === 0}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 text-xs font-semibold transition disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            Export Financial CSV
          </button>

          <button
            onClick={handleExportJson}
            disabled={parsedRows.length === 0}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/40 text-xs font-semibold transition disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5 text-purple-400" />
            Audit JSON
          </button>
        </div>
      </div>

      {/* Feedback Banner if any */}
      {feedbackMessage && (
        <div
          className={`p-4 rounded-xl text-xs flex items-center justify-between border ${
            feedbackMessage.type === 'success'
              ? 'bg-emerald-950/40 text-emerald-300 border-emerald-500/30'
              : 'bg-cyan-950/40 text-cyan-300 border-cyan-500/30'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{feedbackMessage.text}</span>
          </div>
          <button
            onClick={() => setFeedbackMessage(null)}
            className="text-slate-400 hover:text-white ml-2 text-sm"
          >
            ✕
          </button>
        </div>
      )}

      {/* File Upload Dropzone & Contract Split Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upload Dropzone (2 cols) */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-white text-base flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-emerald-400" /> Statement CSV Ingestion
            </h3>
            <span className="text-xs text-slate-400 font-mono">
              {parsedRows.length > 0 ? `${parsedRows.length.toLocaleString()} rows parsed` : 'Awaiting statement'}
            </span>
          </div>

          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-700/80 hover:border-cyan-500/80 rounded-xl p-6 cursor-pointer bg-slate-950/50 hover:bg-slate-950 transition group">
            <Upload className="w-8 h-8 text-slate-400 group-hover:text-cyan-400 transition mb-2" />
            <div className="text-xs font-semibold text-slate-200">
              Drop distributor statement CSV here or <span className="text-cyan-400 underline">browse</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1 text-center">
              Supports DistroKid, TuneCore, CD Baby, or custom DSP royalty statements
            </p>
            <input
              type="file"
              accept=".csv,.tsv,.txt"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>

        {/* Master vs Artist Royalty Split Controls */}
        <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-white text-base flex items-center gap-2">
              <Sliders className="w-5 h-5 text-cyan-400" /> Contract Split Model
            </h3>
            <span className="text-xs px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-bold">
              Active
            </span>
          </div>

          <div className="space-y-4 text-xs">
            {/* Master Share Slider */}
            <div>
              <div className="flex justify-between mb-1.5">
                <span className="text-slate-300 font-medium">Record Label Master Share:</span>
                <span className="font-bold text-cyan-400">{masterSharePct}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={masterSharePct}
                onChange={(e) => setMasterSharePct(Number(e.target.value))}
                className="w-full accent-cyan-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                <span>0% Indie (100% Artist)</span>
                <span>50/50 Joint</span>
                <span>80% Major</span>
              </div>
            </div>

            {/* Artist Share Preview */}
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 flex items-center justify-between">
              <span className="text-slate-400">Artist Royalty Share:</span>
              <span className="font-black text-purple-400 text-sm">{100 - masterSharePct}%</span>
            </div>

            {/* Distro Fee Setting */}
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-300">Distributor Fee Deduction:</span>
                <span className="font-bold text-slate-200">{distroFeePct}%</span>
              </div>
              <p className="text-[10px] text-slate-400">
                DistroKid is typically 0% (flat subscription), TuneCore / CD Baby may deduct 9%–15%.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Financial Executive KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-medium">Gross Royalties</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-xl font-black text-white">${summary.totalGross.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
          <div className="text-[11px] text-emerald-400 flex items-center gap-1 mt-1 font-semibold">
            <TrendingUp className="w-3 h-3" /> Across {summary.dspBreakdown.length} DSPs
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-medium">Net Label Profit</span>
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-xl font-black text-cyan-400">${summary.labelShareAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
          <div className="text-[11px] text-slate-400 mt-1 font-medium">{masterSharePct}% Label Share</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-medium">Artist Payable</span>
            <Music2 className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-xl font-black text-purple-400">${summary.artistShareAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
          <div className="text-[11px] text-slate-400 mt-1">{100 - masterSharePct}% Artist Share</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-medium">Total Streams</span>
            <Layers className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-xl font-black text-white">{summary.totalStreams.toLocaleString()}</div>
          <div className="text-[11px] text-blue-400 mt-1 font-semibold">Monetized Plays</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-medium">Blended Rate</span>
            <Percent className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-xl font-black text-amber-400">${summary.blendedPerStreamRate.toFixed(5)}</div>
          <div className="text-[11px] text-slate-400 mt-1">Per stream global avg</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-medium">Distro Fees</span>
            <DollarSign className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-xl font-black text-slate-300">${summary.totalDistroFees.toFixed(2)}</div>
          <div className="text-[11px] text-emerald-400 mt-1 font-semibold">0% Flat DistroKid</div>
        </div>
      </div>

      {/* Month over Month Trend & DSP Share 2-Column Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Month over Month Progression */}
        <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-white text-base">Month-over-Month Revenue Progression</h3>
              <p className="text-xs text-slate-400">Statement reporting periods & organic revenue growth</p>
            </div>
            <TrendingUp className="w-5 h-5 text-cyan-400" />
          </div>

          <div className="space-y-3 pt-2">
            {summary.monthlyTrend.map((m) => {
              const maxGross = Math.max(...summary.monthlyTrend.map((t) => t.gross), 1);
              const barWidthPct = Math.round((m.gross / maxGross) * 100);

              return (
                <div key={m.month} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-200 font-semibold font-mono">{m.month}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-slate-400">{m.streams.toLocaleString()} streams</span>
                      <span className="font-bold text-emerald-400">${m.gross.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                    </div>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 rounded-full transition-all duration-500"
                      style={{ width: `${barWidthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* DSP Market Share */}
        <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-white text-base">DSP Streaming Platform Share</h3>
              <p className="text-xs text-slate-400">Revenue contributions across retail streaming services</p>
            </div>
            <Layers className="w-5 h-5 text-purple-400" />
          </div>

          <div className="space-y-3 pt-2">
            {summary.dspBreakdown.map((d) => (
              <div key={d.dsp} className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-white">{d.dsp}</div>
                  <div className="text-[11px] text-slate-400">
                    {d.streams.toLocaleString()} streams • ${d.gross.toFixed(2)}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs font-black text-cyan-400">{d.percentage}%</span>
                  <div className="text-[10px] text-slate-400">
                    ${(d.gross / (d.streams || 1)).toFixed(5)}/stream
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Artist Recoupment Advance Tracker Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-white text-base">Artist Advance Recoupment Tracker</h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-500/20 text-purple-300">
                Automated Ledger
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Tracks unrecouped recording advances against accumulated artist streaming royalties
            </p>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            {summary.artistRecoupments.filter((a) => a.isRecouped).length} / {summary.artistRecoupments.length} Recouped
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-950/60 text-slate-400 border-b border-slate-800 uppercase tracking-wider font-semibold">
                <th className="py-3 px-4">Artist</th>
                <th className="py-3 px-4 text-right">Advance Disbursed</th>
                <th className="py-3 px-4 text-right">Artist Royalties (30%)</th>
                <th className="py-3 px-4 text-right">Recouped Amount</th>
                <th className="py-3 px-4 text-right">Remaining Balance</th>
                <th className="py-3 px-4 text-center">Recoupment Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {summary.artistRecoupments.map((rec) => (
                <tr key={rec.artistId} className="hover:bg-slate-800/30 transition">
                  <td className="py-3.5 px-4 font-bold text-white flex items-center gap-2">
                    <Music2 className="w-3.5 h-3.5 text-cyan-400" />
                    {rec.artistName}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-slate-300">
                    ${rec.advanceAmount.toFixed(2)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-cyan-400 font-bold">
                    ${rec.accumulatedEarnings.toFixed(2)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-emerald-400 font-bold">
                    ${rec.recoupedAmount.toFixed(2)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-slate-200">
                    ${rec.remainingAdvance.toFixed(2)}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    {rec.isRecouped ? (
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" /> FULLY RECOUPED
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 inline-flex items-center gap-1">
                        <AlertCircle className="w-3 h-3 text-amber-400" /> RECOUPING ({Math.round((rec.recoupedAmount / (rec.advanceAmount || 1)) * 100)}%)
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Raw Statement Line Items Explorer Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-white text-base">Statement Row Audit Explorer</h3>
            <p className="text-xs text-slate-400">Search and audit raw parsed statement items by ISRC, artist, or DSP</p>
          </div>

          {/* Search & Filters */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search track, artist, ISRC..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-slate-950 border border-slate-800 text-xs text-white rounded-lg pl-8 pr-3 py-1.5 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <select
              value={selectedDspFilter}
              onChange={(e) => setSelectedDspFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 text-xs text-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-cyan-500"
            >
              <option value="ALL">All DSPs</option>
              {dspList.map((dsp) => (
                <option key={dsp} value={dsp}>
                  {dsp}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto max-h-96">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-slate-950/90 backdrop-blur-sm z-10">
              <tr className="text-slate-400 border-b border-slate-800 uppercase tracking-wider font-semibold">
                <th className="py-2.5 px-4">Period</th>
                <th className="py-2.5 px-4">DSP Store</th>
                <th className="py-2.5 px-4">Track Title</th>
                <th className="py-2.5 px-4">ISRC</th>
                <th className="py-2.5 px-4">Artist</th>
                <th className="py-2.5 px-4 text-center">Country</th>
                <th className="py-2.5 px-4 text-right">Streams</th>
                <th className="py-2.5 px-4 text-right">Gross (USD)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {filteredRows.slice(0, 50).map((row, idx) => (
                <tr key={`${row.isrc}-${idx}`} className="hover:bg-slate-800/30 transition">
                  <td className="py-2.5 px-4 text-slate-400">{row.saleMonth}</td>
                  <td className="py-2.5 px-4 font-sans font-semibold text-white">{row.store}</td>
                  <td className="py-2.5 px-4 font-sans text-slate-200">{row.title}</td>
                  <td className="py-2.5 px-4 text-cyan-400">{row.isrc}</td>
                  <td className="py-2.5 px-4 font-sans text-slate-300">{row.artist}</td>
                  <td className="py-2.5 px-4 text-center text-slate-400">{row.country}</td>
                  <td className="py-2.5 px-4 text-right text-slate-200">{row.quantity.toLocaleString()}</td>
                  <td className="py-2.5 px-4 text-right font-bold text-emerald-400">${row.grossAmount.toFixed(4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredRows.length > 50 && (
          <div className="p-3 border-t border-slate-800 text-center text-[11px] text-slate-400 bg-slate-950/60">
            Showing first 50 of {filteredRows.length.toLocaleString()} matching records. Use Export Financial CSV for the complete statement.
          </div>
        )}
      </div>
    </div>
  );
};
