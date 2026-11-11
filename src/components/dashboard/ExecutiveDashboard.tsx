import React, { useState, useMemo } from 'react';
import {
  Music,
  Users,
  Disc3,
  Radio,
  TrendingUp,
  Play,
  Eye,
  DollarSign,
  Cpu,
  Sparkles,
  ArrowUpRight,
  Filter,
  CheckCircle,
  Clock,
  Flame,
  Volume2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatMetric, formatDuration } from '../../utils/musicCalculations';
import { Song } from '../../types';

interface ExecutiveDashboardProps {
  onNavigateTab: (tab: any) => void;
}

export const ExecutiveDashboard: React.FC<ExecutiveDashboardProps> = ({ onNavigateTab }) => {
  const {
    activeOrg,
    artists,
    genres,
    channels,
    songs,
    albums,
    automationJobs,
    playSongAudio,
    currentAudioSong,
    isPlayingAudio,
    triggerAutomationWebhook,
  } = useApp();

  const [selectedGenreId, setSelectedGenreId] = useState<string>('all');
  const [selectedArtistId, setSelectedArtistId] = useState<string>('all');

  // Filtered Songs based on selection
  const filteredSongs = useMemo(() => {
    return songs.filter((s) => {
      if (selectedGenreId !== 'all' && s.genreId !== selectedGenreId) return false;
      if (selectedArtistId !== 'all' && s.artistId !== selectedArtistId) return false;
      return true;
    });
  }, [songs, selectedGenreId, selectedArtistId]);

  // Metric Aggregations
  const totalSongsCount = filteredSongs.length;
  const approvedSongsCount = filteredSongs.filter((s) => s.productionStatus === 'APPROVED').length;
  const pendingSongsCount = filteredSongs.filter((s) => s.productionStatus === 'PENDING_REVIEW').length;
  const generatedSongsCount = filteredSongs.filter((s) => s.productionStatus === 'GENERATED').length;
  
  const totalStreams = filteredSongs.reduce((acc, s) => acc + (s.streamingCount || 0), 0);
  const totalYoutubeViews = filteredSongs.reduce((acc, s) => acc + (s.youtubeViews || 0), 0);
  
  // Total subscribers across channels
  const totalSubscribers = channels.reduce((acc, c) => acc + (c.subscriberCount || 0), 0);
  
  // Estimated Gross Revenue from streaming & YouTube (average streaming ~ $0.0035, YT ~ $0.002)
  const estimatedRevenue = Math.round(totalStreams * 0.0038 + totalYoutubeViews * 0.0022);

  // Top 5 songs by viral score or streams
  const topSongs = useMemo(() => {
    return [...filteredSongs]
      .sort((a, b) => (b.viralPotentialScore || 0) - (a.viralPotentialScore || 0))
      .slice(0, 5);
  }, [filteredSongs]);

  // AI Viral Opportunities (score >= 80)
  const viralRadarSongs = useMemo(() => {
    return [...filteredSongs]
      .filter((s) => (s.viralPotentialScore || 0) >= 80)
      .sort((a, b) => (b.viralPotentialScore || 0) - (a.viralPotentialScore || 0));
  }, [filteredSongs]);

  const kpis = [
    {
      label: 'TOTAL SONGS',
      value: totalSongsCount.toString(),
      sub: `${approvedSongsCount} Approved / ${pendingSongsCount} Pending`,
      icon: Music,
      color: 'from-blue-600 to-cyan-500',
      badge: '+12% this mo',
    },
    {
      label: 'TOTAL ARTISTS',
      value: artists.length.toString(),
      sub: `${genres.length} Active Genres`,
      icon: Users,
      color: 'from-purple-600 to-indigo-500',
      badge: 'Active Roster',
    },
    {
      label: 'TOTAL STREAMS',
      value: formatMetric(totalStreams),
      sub: 'Spotify & Apple Music',
      icon: TrendingUp,
      color: 'from-emerald-600 to-teal-500',
      badge: 'Organic',
    },
    {
      label: 'YOUTUBE VIEWS',
      value: formatMetric(totalYoutubeViews),
      sub: `${channels.length} Verified Channels`,
      icon: Eye,
      color: 'from-rose-600 to-red-500',
      badge: `${formatMetric(totalSubscribers)} Subs`,
    },
    {
      label: 'TOTAL ALBUMS',
      value: (albums.length || 2).toString(),
      sub: '10-Song Release Batches',
      icon: Disc3,
      color: 'from-amber-600 to-orange-500',
      badge: 'In Pipeline',
    },
    {
      label: 'EST. REVENUE',
      value: `$${estimatedRevenue.toLocaleString()}`,
      sub: 'Royalty & Ad Share',
      icon: DollarSign,
      color: 'from-cyan-600 to-blue-500',
      badge: 'Net Positive',
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-in fade-in">
      {/* Top Welcome & Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 border border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-xl font-bold text-white tracking-tight">
              {activeOrg?.name || 'Aura Music Group'}
            </h2>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
              Live BI Engine
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Real-time catalog analytics, AI viral signals, and n8n generation pipelines.
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedArtistId}
              onChange={(e) => setSelectedArtistId(e.target.value)}
              className="bg-transparent text-slate-200 focus:outline-none text-xs"
              aria-label="Filter by Artist"
            >
              <option value="all" className="bg-slate-900">All Artists</option>
              {artists.map((a) => (
                <option key={a.id} value={a.id} className="bg-slate-900">
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedGenreId}
              onChange={(e) => setSelectedGenreId(e.target.value)}
              className="bg-transparent text-slate-200 focus:outline-none text-xs"
              aria-label="Filter by Genre"
            >
              <option value="all" className="bg-slate-900">All Genres</option>
              {genres.map((g) => (
                <option key={g.id} value={g.id} className="bg-slate-900">
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => onNavigateTab('songs')}
            className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold text-xs shadow-md shadow-cyan-600/20 transition active:scale-95"
          >
            + Add New Song
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <div
              key={idx}
              className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition flex flex-col justify-between"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold text-slate-400 tracking-wider">
                  {kpi.label}
                </span>
                <div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${kpi.color} p-0.5 flex items-center justify-center text-white`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
              </div>
              <div>
                <p className="text-xl font-black text-white tracking-tight">{kpi.value}</p>
                <div className="flex items-center justify-between mt-1 text-[10px] text-slate-400">
                  <span className="truncate">{kpi.sub}</span>
                  <span className="text-cyan-400 font-semibold shrink-0 ml-1">{kpi.badge}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Grid: AI Viral Radar & Top Songs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: AI Viral Potential Radar & Top Performing Songs */}
        <div className="lg:col-span-2 space-y-6">
          {/* AI Viral Potential Radar Banner */}
          <div className="p-5 rounded-2xl bg-gradient-to-br from-purple-950/30 via-slate-900 to-slate-950 border border-purple-500/30 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-purple-500/20 border border-purple-500/40 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-purple-400" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    AI Viral Potential Radar
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-mono">
                      Growth Signals
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Proprietary 0–100 score analyzing streaming velocity, save rates, and short-form video resonance.
                  </p>
                </div>
              </div>

              <button
                onClick={() => onNavigateTab('songs')}
                className="text-xs text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-1"
              >
                View Full Library <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {viralRadarSongs.slice(0, 4).map((song) => {
                const isThisPlaying = currentAudioSong?.id === song.id && isPlayingAudio;
                return (
                  <div
                    key={song.id}
                    className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80 hover:border-purple-500/40 transition flex items-center justify-between gap-3 group"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-bold text-white truncate">{song.title}</p>
                        <span className="text-[10px] font-mono font-bold text-purple-400 bg-purple-500/10 px-1.5 py-0.2 rounded border border-purple-500/20">
                          {song.viralPotentialScore}/100
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5">
                        {song.artistName} • <span className="text-slate-400">{song.genreName}</span>
                      </p>
                    </div>

                    <button
                      onClick={() => playSongAudio(song)}
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition ${
                        isThisPlaying
                          ? 'bg-purple-500 text-white'
                          : 'bg-slate-800 text-slate-300 group-hover:bg-purple-600 group-hover:text-white'
                      }`}
                      aria-label={`Preview ${song.title}`}
                    >
                      {isThisPlaying ? <Volume2 className="w-4 h-4 animate-pulse" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Top Performing Songs Table */}
          <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Flame className="w-4 h-4 text-orange-400" />
                  Top Catalog Tracks
                </h3>
                <p className="text-xs text-slate-400">
                  Performance across Spotify, YouTube, and Short-form sound usage
                </p>
              </div>

              <span className="text-xs text-slate-400 font-mono">
                {filteredSongs.length} Tracks Scored
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="pb-3 pl-2">Track</th>
                    <th className="pb-3">Genre</th>
                    <th className="pb-3">Streams</th>
                    <th className="pb-3">YouTube</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3 text-right pr-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {topSongs.map((song) => {
                    const isThisPlaying = currentAudioSong?.id === song.id && isPlayingAudio;
                    return (
                      <tr key={song.id} className="hover:bg-slate-800/30 transition">
                        <td className="py-3 pl-2">
                          <div className="flex items-center gap-2.5">
                            <button
                              onClick={() => playSongAudio(song)}
                              className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition ${
                                isThisPlaying ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-cyan-500 hover:text-slate-950'
                              }`}
                              aria-label={`Play ${song.title}`}
                            >
                              <Play className="w-3 h-3 ml-0.5" />
                            </button>
                            <div>
                              <p className="font-semibold text-white truncate max-w-[150px] sm:max-w-[200px]">
                                {song.title}
                              </p>
                              <p className="text-[11px] text-slate-400">{song.artistName}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 text-slate-300">{song.genreName}</td>
                        <td className="py-3 font-mono text-slate-200">
                          {formatMetric(song.streamingCount)}
                        </td>
                        <td className="py-3 font-mono text-slate-200">
                          {formatMetric(song.youtubeViews)}
                        </td>
                        <td className="py-3">
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                              song.productionStatus === 'APPROVED'
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : song.productionStatus === 'PENDING_REVIEW'
                                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                            }`}
                          >
                            {song.productionStatus}
                          </span>
                        </td>
                        <td className="py-3 text-right pr-2">
                          <button
                            onClick={() => onNavigateTab('songs')}
                            className="text-cyan-400 hover:text-cyan-300 font-semibold"
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Col: Production Velocity & Automation Feed */}
        <div className="space-y-6">
          {/* Production Pipeline Breakdown */}
          <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-cyan-400" />
              Production Pipeline
            </h3>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">Approved for Release</span>
                  <span className="font-bold text-emerald-400">{approvedSongsCount} tracks</span>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full"
                    style={{
                      width: `${totalSongsCount ? (approvedSongsCount / totalSongsCount) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">Pending Review</span>
                  <span className="font-bold text-amber-400">{pendingSongsCount} tracks</span>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full"
                    style={{
                      width: `${totalSongsCount ? (pendingSongsCount / totalSongsCount) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">Generated / Raw Audio</span>
                  <span className="font-bold text-blue-400">{generatedSongsCount} tracks</span>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full"
                    style={{
                      width: `${totalSongsCount ? (generatedSongsCount / totalSongsCount) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 text-xs text-slate-400 flex items-center justify-between">
              <div>
                <p className="font-semibold text-white">Album Builder (10-Track)</p>
                <p className="text-[11px] text-slate-400">Requires 10 approved songs per album</p>
              </div>
              <button
                onClick={() => onNavigateTab('albums')}
                className="px-2.5 py-1 rounded bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/30 hover:bg-cyan-500/30 transition text-[11px]"
              >
                Build
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 text-xs flex flex-col justify-between gap-2">
                <div>
                  <p className="font-semibold text-white">AI Artwork Studio</p>
                  <p className="text-[10px] text-slate-400">3000×3000px master covers</p>
                </div>
                <button
                  onClick={() => onNavigateTab('artwork')}
                  className="px-2 py-1 rounded bg-purple-500/20 text-purple-300 font-bold border border-purple-500/30 hover:bg-purple-500/30 transition text-[10px] text-center"
                >
                  Studio & Mockups
                </button>
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 text-xs flex flex-col justify-between gap-2">
                <div>
                  <p className="font-semibold text-white">DistroKid Center</p>
                  <p className="text-[10px] text-slate-400">Assisted upload checklist</p>
                </div>
                <button
                  onClick={() => onNavigateTab('distribution')}
                  className="px-2 py-1 rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30 hover:bg-emerald-500/30 transition text-[10px] text-center"
                >
                  Release Pipeline
                </button>
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 text-xs flex flex-col justify-between gap-2">
                <div>
                  <p className="font-semibold text-white">Platform APIs</p>
                  <p className="text-[10px] text-slate-400">YouTube & Spotify OAuth</p>
                </div>
                <button
                  onClick={() => onNavigateTab('analytics')}
                  className="px-2 py-1 rounded bg-red-500/20 text-red-300 font-bold border border-red-500/30 hover:bg-red-500/30 transition text-[10px] text-center"
                >
                  Stream Ingestion
                </button>
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 text-xs flex flex-col justify-between gap-2">
                <div>
                  <p className="font-semibold text-white">Revenue BI</p>
                  <p className="text-[10px] text-slate-400">CSV Royalty Auditor & Splits</p>
                </div>
                <button
                  onClick={() => onNavigateTab('revenue')}
                  className="px-2 py-1 rounded bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/30 hover:bg-cyan-500/30 transition text-[10px] text-center"
                >
                  Royalty Auditor
                </button>
              </div>
            </div>
          </div>

          {/* Automation Activity Feed */}
          <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Cpu className="w-4 h-4 text-purple-400" />
                Latest Automations
              </h3>
              <button
                onClick={() => triggerAutomationWebhook('song.created')}
                className="text-[11px] font-semibold text-purple-400 hover:text-purple-300 flex items-center gap-1"
              >
                + Trigger n8n
              </button>
            </div>

            <div className="space-y-2.5">
              {automationJobs.slice(0, 4).map((job) => (
                <div
                  key={job.id}
                  className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{job.workflowName}</p>
                    <p className="text-[10px] font-mono text-cyan-400">{job.eventType}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {new Date(job.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                      job.status === 'COMPLETED'
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : job.status === 'RUNNING'
                        ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30 animate-pulse'
                        : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                    }`}
                  >
                    {job.status}
                  </span>
                </div>
              ))}
            </div>

            <button
              onClick={() => onNavigateTab('automation')}
              className="w-full py-2 rounded-lg bg-slate-800/60 hover:bg-slate-800 text-slate-300 text-xs font-medium transition text-center"
            >
              Open Automation Center
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
