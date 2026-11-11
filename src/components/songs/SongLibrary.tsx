import React, { useState, useMemo } from 'react';
import {
  Music,
  Play,
  Pause,
  Plus,
  Search,
  Filter,
  CheckCircle,
  XCircle,
  Clock,
  FileText,
  Trash2,
  Edit,
  ExternalLink,
  Disc,
  FileAudio,
  Sparkles,
  X,
  Volume2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { Song, SongProductionStatus } from '../../types';
import { formatDuration, formatMetric } from '../../utils/musicCalculations';

export const SongLibrary: React.FC = () => {
  const {
    songs,
    artists,
    genres,
    activeOrgId,
    createSong,
    updateSong,
    deleteSong,
    playSongAudio,
    currentAudioSong,
    isPlayingAudio,
    showToast,
  } = useApp();

  const { canPerform } = useAuth();
  const canApprove = canPerform('approve_songs');

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [artistFilter, setArtistFilter] = useState<string>('ALL');
  const [genreFilter, setGenreFilter] = useState<string>('ALL');

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingSong, setEditingSong] = useState<Song | null>(null);
  const [viewingLyricsSong, setViewingLyricsSong] = useState<Song | null>(null);

  // Add Song Form State
  const [newTitle, setNewTitle] = useState('');
  const [newArtistId, setNewArtistId] = useState(artists[0]?.id || '');
  const [newGenreId, setNewGenreId] = useState(genres[0]?.id || '');
  const [newDriveFileId, setNewDriveFileId] = useState('');
  const [newDuration, setNewDuration] = useState(195);
  const [newBpm, setNewBpm] = useState(124);
  const [newLyrics, setNewLyrics] = useState('');
  const [newLanguage, setNewLanguage] = useState('English');
  const [newAudioUrl, setNewAudioUrl] = useState('');

  // Filtered List
  const filteredSongs = useMemo(() => {
    return songs.filter((s) => {
      if (statusFilter !== 'ALL' && s.productionStatus !== statusFilter) return false;
      if (artistFilter !== 'ALL' && s.artistId !== artistFilter) return false;
      if (genreFilter !== 'ALL' && s.genreId !== genreFilter) return false;
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        const matchTitle = s.title.toLowerCase().includes(term);
        const matchArtist = s.artistName.toLowerCase().includes(term);
        const matchDrive = (s.driveFileId || '').toLowerCase().includes(term);
        if (!matchTitle && !matchArtist && !matchDrive) return false;
      }
      return true;
    });
  }, [songs, statusFilter, artistFilter, genreFilter, searchTerm]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      showToast('Please enter a song title', 'warning');
      return;
    }

    const selectedArtist = artists.find((a) => a.id === newArtistId) || artists[0];
    const selectedGenre = genres.find((g) => g.id === newGenreId) || genres[0];

    await createSong({
      title: newTitle.trim(),
      artistId: selectedArtist ? selectedArtist.id : 'art-default',
      artistName: selectedArtist ? selectedArtist.name : 'Unknown Artist',
      genreId: selectedGenre ? selectedGenre.id : 'gen-default',
      genreName: selectedGenre ? selectedGenre.name : 'Pop',
      organizationId: activeOrgId,
      durationSeconds: Number(newDuration) || 180,
      bpm: Number(newBpm) || 120,
      lyrics: newLyrics.trim() || undefined,
      language: newLanguage,
      audioUrl: newAudioUrl.trim() || 'https://actions.google.com/sounds/v1/water/rain_heavy.ogg',
      driveFileId: newDriveFileId.trim() || `1Drive_${Date.now().toString(36)}`,
      productionDate: new Date().toISOString().split('T')[0],
      productionStatus: 'PENDING_REVIEW',
      distributionStatus: 'NOT_QUEUED',
      viralPotentialScore: Math.floor(Math.random() * 25) + 70, // calculated initial range
    });

    // Reset
    setNewTitle('');
    setNewLyrics('');
    setNewDriveFileId('');
    setIsAddModalOpen(false);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSong) return;
    await updateSong(editingSong.id, {
      title: editingSong.title,
      bpm: editingSong.bpm,
      durationSeconds: editingSong.durationSeconds,
      lyrics: editingSong.lyrics,
      driveFileId: editingSong.driveFileId,
      productionStatus: editingSong.productionStatus,
    });
    setEditingSong(null);
  };

  const handleQuickStatusChange = async (songId: string, newStatus: SongProductionStatus) => {
    if (!canApprove) {
      showToast('Permission Denied: Only Super Admin and Music Managers can approve tracks.', 'error');
      return;
    }
    await updateSong(songId, { productionStatus: newStatus });
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-in fade-in">
      {/* Top Header & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 border border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Music className="w-5 h-5 text-cyan-400" />
            <h2 className="text-xl font-bold text-white tracking-tight">Song Library</h2>
            <span className="text-xs font-mono text-cyan-300 px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/20">
              {filteredSongs.length} Tracks
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Central repository of generated music assets, lyrics, Google Drive file linkages, and status lifecycle.
          </p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-lg shadow-cyan-500/20 transition active:scale-95 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Register New Song</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative w-full max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter by title, artist, or Drive ID..."
              className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-200 placeholder-slate-500 rounded-lg pl-8 pr-3 py-1.5 focus:outline-none focus:border-cyan-500 transition"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-cyan-500"
            aria-label="Filter songs by status"
          >
            <option value="ALL">All Statuses</option>
            <option value="APPROVED">APPROVED</option>
            <option value="PENDING_REVIEW">PENDING REVIEW</option>
            <option value="GENERATED">GENERATED</option>
            <option value="REJECTED">REJECTED</option>
            <option value="ASSIGNED_TO_ALBUM">ASSIGNED TO ALBUM</option>
            <option value="READY_FOR_DISTRIBUTION">READY FOR DISTRIBUTION</option>
            <option value="PUBLISHED">PUBLISHED</option>
          </select>

          {/* Artist Filter */}
          <select
            value={artistFilter}
            onChange={(e) => setArtistFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-cyan-500"
            aria-label="Filter songs by artist"
          >
            <option value="ALL">All Artists</option>
            {artists.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>

          {/* Genre Filter */}
          <select
            value={genreFilter}
            onChange={(e) => setGenreFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-cyan-500"
            aria-label="Filter songs by genre"
          >
            <option value="ALL">All Genres</option>
            {genres.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Songs Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 pl-4">Song Title</th>
                <th className="py-3.5">Artist & Genre</th>
                <th className="py-3.5">Duration / BPM</th>
                <th className="py-3.5">Drive Asset ID</th>
                <th className="py-3.5">Viral Score</th>
                <th className="py-3.5">Production Status</th>
                <th className="py-3.5 text-right pr-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredSongs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Music className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                    <p className="font-semibold text-slate-300">No songs match criteria</p>
                    <p className="text-xs text-slate-400">Try adjusting filters or add a new track</p>
                  </td>
                </tr>
              ) : (
                filteredSongs.map((song) => {
                  const isThisPlaying = currentAudioSong?.id === song.id && isPlayingAudio;
                  return (
                    <tr key={song.id} className="hover:bg-slate-800/30 transition group">
                      {/* Title & Preview Button */}
                      <td className="py-3 pl-4">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => playSongAudio(song)}
                            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition ${
                              isThisPlaying
                                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                                : 'bg-slate-800 text-slate-300 hover:bg-cyan-500 hover:text-slate-950'
                            }`}
                            aria-label={`Preview ${song.title}`}
                          >
                            {isThisPlaying ? (
                              <Volume2 className="w-4 h-4 animate-pulse" />
                            ) : (
                              <Play className="w-3.5 h-3.5 ml-0.5" />
                            )}
                          </button>
                          <div className="min-w-0">
                            <p className="font-bold text-white text-xs truncate max-w-[180px] sm:max-w-[240px]">
                              {song.title}
                            </p>
                            <p className="text-[10px] text-slate-400 font-mono">
                              ID: {song.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Artist & Genre */}
                      <td className="py-3">
                        <p className="font-semibold text-slate-200">{song.artistName}</p>
                        <span className="text-[10px] text-cyan-400">{song.genreName}</span>
                      </td>

                      {/* Duration / BPM */}
                      <td className="py-3 font-mono text-slate-300">
                        {formatDuration(song.durationSeconds)} • {song.bpm || 124} BPM
                      </td>

                      {/* Google Drive Location */}
                      <td className="py-3">
                        {song.driveFileId ? (
                          <div className="flex items-center gap-1.5">
                            <FileAudio className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span
                              className="font-mono text-[11px] text-slate-300 truncate max-w-[120px]"
                              title={`Google Drive File ID: ${song.driveFileId}`}
                            >
                              {song.driveFileId}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-400 italic">No Drive link</span>
                        )}
                      </td>

                      {/* Viral Score */}
                      <td className="py-3">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-mono font-bold text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">
                            {song.viralPotentialScore || 75}/100
                          </span>
                        </div>
                      </td>

                      {/* Status & Quick Toggle */}
                      <td className="py-3">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              song.productionStatus === 'APPROVED'
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : song.productionStatus === 'PENDING_REVIEW'
                                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                : song.productionStatus === 'REJECTED'
                                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                                : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                            }`}
                          >
                            {song.productionStatus}
                          </span>

                          {/* Quick Approval / Rejection buttons */}
                          {song.productionStatus === 'PENDING_REVIEW' && canApprove && (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handleQuickStatusChange(song.id, 'APPROVED')}
                                className="p-1 text-emerald-400 hover:text-emerald-300 rounded hover:bg-emerald-500/10"
                                title="Approve song"
                                aria-label="Approve song"
                              >
                                <CheckCircle className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleQuickStatusChange(song.id, 'REJECTED')}
                                className="p-1 text-rose-400 hover:text-rose-300 rounded hover:bg-rose-500/10"
                                title="Reject song"
                                aria-label="Reject song"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3 pr-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {/* Lyrics button */}
                          <button
                            onClick={() => setViewingLyricsSong(song)}
                            className="p-1.5 text-slate-400 hover:text-cyan-300 hover:bg-slate-800 rounded transition"
                            title="View Lyrics"
                            aria-label={`View lyrics for ${song.title}`}
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </button>

                          {/* Edit button */}
                          <button
                            onClick={() => setEditingSong(song)}
                            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition"
                            title="Edit Metadata"
                            aria-label={`Edit metadata for ${song.title}`}
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>

                          {/* Delete button */}
                          <button
                            onClick={() => {
                              if (confirm(`Delete song "${song.title}" from catalog?`)) {
                                deleteSong(song.id);
                              }
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded transition"
                            title="Delete Song"
                            aria-label={`Delete ${song.title}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD SONG MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-cyan-400" />
                Register New Song
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 overflow-y-auto space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Song Title *
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Electric Mirage"
                  className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Artist *</label>
                  <select
                    value={newArtistId}
                    onChange={(e) => setNewArtistId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500"
                  >
                    {artists.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.primaryGenre})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Genre *</label>
                  <select
                    value={newGenreId}
                    onChange={(e) => setNewGenreId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500"
                  >
                    {genres.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">
                    Duration (Sec)
                  </label>
                  <input
                    type="number"
                    value={newDuration}
                    onChange={(e) => setNewDuration(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">BPM</label>
                  <input
                    type="number"
                    value={newBpm}
                    onChange={(e) => setNewBpm(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Language</label>
                  <input
                    type="text"
                    value={newLanguage}
                    onChange={(e) => setNewLanguage(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Google Drive File ID / Location
                </label>
                <input
                  type="text"
                  value={newDriveFileId}
                  onChange={(e) => setNewDriveFileId(e.target.value)}
                  placeholder="e.g. 1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs"
                  className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500 font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Lyrics & Production Notes
                </label>
                <textarea
                  rows={4}
                  value={newLyrics}
                  onChange={(e) => setNewLyrics(e.target.value)}
                  placeholder="[Verse 1]..."
                  className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg p-3 focus:outline-none focus:border-cyan-500 font-mono"
                />
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-md shadow-cyan-500/20 transition active:scale-95"
                >
                  Create Song Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT SONG MODAL */}
      {editingSong && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Edit className="w-4 h-4 text-cyan-400" />
                Edit Song: {editingSong.title}
              </h3>
              <button
                onClick={() => setEditingSong(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
                aria-label="Close edit modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-6 overflow-y-auto space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={editingSong.title}
                  onChange={(e) => setEditingSong({ ...editingSong, title: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Production Status
                </label>
                <select
                  value={editingSong.productionStatus}
                  onChange={(e) =>
                    setEditingSong({
                      ...editingSong,
                      productionStatus: e.target.value as SongProductionStatus,
                    })
                  }
                  className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500"
                >
                  <option value="GENERATED">GENERATED</option>
                  <option value="PENDING_REVIEW">PENDING REVIEW</option>
                  <option value="APPROVED">APPROVED</option>
                  <option value="REJECTED">REJECTED</option>
                  <option value="ASSIGNED_TO_ALBUM">ASSIGNED TO ALBUM</option>
                  <option value="READY_FOR_DISTRIBUTION">READY FOR DISTRIBUTION</option>
                  <option value="DISTRIBUTED">DISTRIBUTED</option>
                  <option value="PUBLISHED">PUBLISHED</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Google Drive File ID
                </label>
                <input
                  type="text"
                  value={editingSong.driveFileId || ''}
                  onChange={(e) => setEditingSong({ ...editingSong, driveFileId: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500 font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Lyrics</label>
                <textarea
                  rows={4}
                  value={editingSong.lyrics || ''}
                  onChange={(e) => setEditingSong({ ...editingSong, lyrics: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg p-3 focus:outline-none focus:border-cyan-500 font-mono"
                />
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingSong(null)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-md shadow-cyan-500/20 transition active:scale-95"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW LYRICS DRAWER / MODAL */}
      {viewingLyricsSong && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div>
                <h3 className="font-bold text-base text-white">{viewingLyricsSong.title}</h3>
                <p className="text-xs text-slate-400">
                  {viewingLyricsSong.artistName} • {viewingLyricsSong.language}
                </p>
              </div>
              <button
                onClick={() => setViewingLyricsSong(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
                aria-label="Close lyrics drawer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto">
              {viewingLyricsSong.lyrics ? (
                <pre className="text-xs text-slate-200 font-sans whitespace-pre-wrap leading-relaxed bg-slate-950/60 p-4 rounded-xl border border-slate-800/80">
                  {viewingLyricsSong.lyrics}
                </pre>
              ) : (
                <p className="text-xs text-slate-400 italic text-center py-8">
                  No lyrics documented for this track yet. Edit the song to add lyric segments.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
