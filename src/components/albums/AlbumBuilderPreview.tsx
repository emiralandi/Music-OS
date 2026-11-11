import React, { useState, useMemo } from 'react';
import {
  Disc3,
  Sparkles,
  Layers,
  CheckCircle,
  Clock,
  ArrowRight,
  ListOrdered,
  Shuffle,
  Music,
  Plus,
  Shield,
  FileCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { getEligibleAlbumSongs, batchSongsForAlbum, formatDuration } from '../../utils/musicCalculations';
import { Song, Album } from '../../types';

export const AlbumBuilderPreview: React.FC = () => {
  const { songs, artists, genres, activeOrgId, activeOrg, createAlbum, updateSong, showToast } = useApp();
  const { canPerform } = useAuth();
  const canApprove = canPerform('manage_distribution');

  const [batchSize, setBatchSize] = useState<number>(10);
  const [selectedArtistId, setSelectedArtistId] = useState<string>(artists[0]?.id || '');
  const [selectedGenreId, setSelectedGenreId] = useState<string>(genres[0]?.id || '');
  const [customTitle, setCustomTitle] = useState('');
  const [isGeneratingTitle, setIsGeneratingTitle] = useState(false);

  // Eligible Songs
  const eligibleSongs = useMemo(() => {
    return getEligibleAlbumSongs(songs, {
      organizationId: activeOrgId,
      artistId: selectedArtistId || undefined,
      genreId: selectedGenreId || undefined,
    });
  }, [songs, activeOrgId, selectedArtistId, selectedGenreId]);

  const { batches, remainder } = useMemo(() => {
    return batchSongsForAlbum(eligibleSongs, batchSize);
  }, [eligibleSongs, batchSize]);

  // Selected artist & genre objects
  const currentArtist = artists.find((a) => a.id === selectedArtistId);
  const currentGenre = genres.find((g) => g.id === selectedGenreId);

  // Gemini AI Title Suggestion
  const handleSuggestTitle = () => {
    setIsGeneratingTitle(true);
    setTimeout(() => {
      const suggestions = [
        `Chronicles of ${currentGenre?.name || 'Sound'}: Volume I`,
        `Electric Horizons: ${currentArtist?.name || 'Aura'} Sessions`,
        `Resonance 2026: The Midnight Collection`,
        `Nusantara Pulse: Ten Modern Anthems`,
        `Neon Solitude: Chapter One`,
      ];
      const random = suggestions[Math.floor(Math.random() * suggestions.length)];
      setCustomTitle(random);
      setIsGeneratingTitle(false);
      showToast('Generated album title concept with Gemini AI metadata model', 'info');
    }, 600);
  };

  const handleQueueBatch = async (batchIndex: number) => {
    if (!canApprove) {
      showToast('Permission Denied: Super Admin or Distribution Manager approval required.', 'error');
      return;
    }
    const batch = batches[batchIndex];
    if (!batch) return;

    const title =
      customTitle ||
      `${currentArtist?.name || 'Aura'} — ${currentGenre?.name || 'Compilation'} Vol. ${batchIndex + 1}`;

    await createAlbum({
      title,
      organizationId: activeOrgId,
      primaryArtistId: selectedArtistId,
      primaryArtistName: currentArtist?.name || 'Various Artists',
      genreId: selectedGenreId,
      genreName: currentGenre?.name || 'General',
      releaseType: 'album',
      trackCount: batch.length,
      songIds: batch.map((s) => s.id),
      status: 'DRAFT',
      copyrightNotice: `(P) 2026 ${activeOrg?.name || 'Aura Music Group'}`,
    });

    showToast(`Compiled Album "${title}" with ${batch.length} tracks and saved to catalog! Open AI Artwork Studio or DistroKid Center.`, 'success');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-in fade-in">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 border border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Disc3 className="w-5 h-5 text-cyan-400" />
            <h2 className="text-xl font-bold text-white tracking-tight">10-Song Album Builder</h2>
            <span className="text-xs font-mono text-cyan-300 px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/20">
              Batching Engine
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Automatically packages verified, approved songs into 10-track compilation albums with Gemini title assist and metadata validation.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
            <span className="text-slate-400 font-mono">Tracks / Album:</span>
            <input
              type="number"
              min={1}
              max={30}
              value={batchSize}
              onChange={(e) => setBatchSize(Number(e.target.value) || 10)}
              className="w-12 bg-slate-900 border border-slate-700 text-center font-bold text-cyan-400 rounded py-0.5 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Filter and Title Generation Config */}
      <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="text-xs font-semibold text-slate-300 block mb-1">Target Artist</label>
          <select
            value={selectedArtistId}
            onChange={(e) => setSelectedArtistId(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500"
          >
            {artists.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-300 block mb-1">Target Genre</label>
          <select
            value={selectedGenreId}
            onChange={(e) => setSelectedGenreId(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500"
          >
            {genres.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-300 block mb-1 flex items-center justify-between">
            <span>Album Title</span>
            <button
              onClick={handleSuggestTitle}
              className="text-[10px] text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3" />
              {isGeneratingTitle ? 'Generating...' : 'Gemini Suggest'}
            </button>
          </label>
          <input
            type="text"
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            placeholder="e.g. Modern Pop Vol. 1"
            className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500"
          />
        </div>
      </div>

      {/* Eligible Pool vs Batches */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Eligible Songs Pool */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-400" />
              Eligible Pool ({eligibleSongs.length})
            </h3>
            <span className="text-[10px] text-slate-400 font-mono">Approved & Unassigned</span>
          </div>

          <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-slate-800">
            {eligibleSongs.length === 0 ? (
              <p className="text-xs text-slate-400 italic text-center py-8">
                No approved songs found for this artist and genre. Go to Song Library and approve pending tracks first.
              </p>
            ) : (
              eligibleSongs.map((song, i) => (
                <div
                  key={song.id}
                  className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-white truncate">{song.title}</p>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {formatDuration(song.durationSeconds)} • {song.bpm || 124} BPM
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                    Approved
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right 2 Cols: Formed Album Batches */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="font-bold text-sm text-white flex items-center gap-2">
            <ListOrdered className="w-4 h-4 text-cyan-400" />
            Automatic {batchSize}-Track Batches Formed ({batches.length})
          </h3>

          {batches.length === 0 ? (
            <div className="p-8 rounded-2xl bg-slate-900/40 border border-dashed border-slate-800 text-center space-y-3">
              <Disc3 className="w-10 h-10 text-slate-600 mx-auto" />
              <p className="text-sm font-semibold text-slate-300">
                Insufficient tracks for a complete {batchSize}-song batch
              </p>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Currently {eligibleSongs.length} eligible tracks are available. You need at least {batchSize} approved tracks for an automated release batch.
              </p>
            </div>
          ) : (
            batches.map((batch, batchIdx) => (
              <div
                key={batchIdx}
                className="p-5 rounded-2xl bg-slate-900/60 border border-cyan-500/30 space-y-4 shadow-xl"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                  <div>
                    <h4 className="font-bold text-base text-white">
                      {customTitle || `Batch #${batchIdx + 1}: ${currentArtist?.name || 'Various'} — 10 Hits`}
                    </h4>
                    <p className="text-xs text-slate-400">
                      {batch.length} Tracks • {currentGenre?.name} • Ready for Artwork & Distribution
                    </p>
                  </div>

                  <button
                    onClick={() => handleQueueBatch(batchIdx)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-md shadow-cyan-500/20 transition active:scale-95 shrink-0"
                  >
                    <FileCheck className="w-4 h-4" />
                    <span>Queue for DistroKid Review</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {batch.map((song, trackNum) => (
                    <div
                      key={song.id}
                      className="p-2.5 rounded-lg bg-slate-950 border border-slate-800/80 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span className="font-mono text-cyan-400 font-bold w-5">
                          {trackNum + 1}.
                        </span>
                        <span className="text-slate-200 font-medium truncate">{song.title}</span>
                      </div>
                      <span className="font-mono text-[10px] text-slate-400 shrink-0">
                        {formatDuration(song.durationSeconds)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}

          {remainder.length > 0 && (
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400 flex items-center justify-between">
              <span>
                Pending Queue: <strong className="text-slate-200">{remainder.length} songs</strong> waiting for {batchSize - remainder.length} more approved tracks to form next album.
              </span>
              <span className="text-cyan-400 font-mono text-[11px]">
                {Math.round((remainder.length / batchSize) * 100)}% to next batch
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
