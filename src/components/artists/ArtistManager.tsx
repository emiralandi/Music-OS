import React, { useState } from 'react';
import { Users2, Plus, Edit, Trash2, Radio, Music, X, Sparkles, Disc } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Artist } from '../../types';
import { formatMetric } from '../../utils/musicCalculations';

export const ArtistManager: React.FC = () => {
  const { artists, genres, channels, songs, activeOrgId, createArtist, updateArtist, deleteArtist, showToast } = useApp();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingArtist, setEditingArtist] = useState<Artist | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [stageName, setStageName] = useState('');
  const [primaryGenre, setPrimaryGenre] = useState(genres[0]?.name || 'Modern Pop');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    await createArtist({
      name: name.trim(),
      stageName: stageName.trim() || name.trim(),
      organizationId: activeOrgId,
      primaryGenre,
      bio: bio.trim() || 'AI-powered recording artist.',
      avatarUrl: avatarUrl.trim() || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&q=80',
      status: 'active',
      channelsCount: 0,
      songsCount: 0,
      monthlyListeners: 150000,
    });

    setName('');
    setStageName('');
    setBio('');
    setAvatarUrl('');
    setIsAddModalOpen(false);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingArtist) return;

    await updateArtist(editingArtist.id, {
      name: editingArtist.name,
      stageName: editingArtist.stageName,
      primaryGenre: editingArtist.primaryGenre,
      bio: editingArtist.bio,
      status: editingArtist.status,
    });
    setEditingArtist(null);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-in fade-in">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 border border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Users2 className="w-5 h-5 text-purple-400" />
            <h2 className="text-xl font-bold text-white tracking-tight">Artist Roster Management</h2>
            <span className="text-xs font-mono text-purple-300 px-2 py-0.5 rounded bg-purple-500/10 border border-purple-500/20">
              {artists.length} Signed Artists
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Multi-artist profiles with flexible many-to-many YouTube channel links and automated song catalog mapping.
          </p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-lg shadow-purple-600/20 transition active:scale-95 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Onboard New Artist</span>
        </button>
      </div>

      {/* Artists Roster Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {artists.map((artist) => {
          const artistSongs = songs.filter((s) => s.artistId === artist.id);
          const totalStreams = artistSongs.reduce((acc, s) => acc + (s.streamingCount || 0), 0);
          const linkedChannels = channels.filter((c) => c.artistIds.includes(artist.id));

          return (
            <div
              key={artist.id}
              className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 flex flex-col justify-between hover:border-slate-700 transition group space-y-4 shadow-lg"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <img
                    src={artist.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&q=80'}
                    alt={artist.name}
                    className="w-14 h-14 rounded-xl object-cover border border-slate-700 shadow-md group-hover:scale-105 transition duration-300"
                  />
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setEditingArtist(artist)}
                      className="p-1.5 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition"
                      aria-label={`Edit ${artist.name}`}
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Remove artist "${artist.name}" from roster?`)) {
                          deleteArtist(artist.id);
                        }
                      }}
                      className="p-1.5 text-slate-400 hover:text-rose-400 rounded hover:bg-slate-800 transition"
                      aria-label={`Delete ${artist.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <h3 className="font-bold text-sm text-white truncate">{artist.name}</h3>
                  <span className="text-[11px] font-semibold text-purple-400">{artist.primaryGenre}</span>
                </div>

                <p className="text-xs text-slate-400 mt-2 line-clamp-2 leading-relaxed">
                  {artist.bio || 'AI label artist.'}
                </p>
              </div>

              {/* Stats Footer */}
              <div className="pt-3 border-t border-slate-800/80 space-y-2">
                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                    <p className="text-[10px] text-slate-400 uppercase font-mono">Tracks</p>
                    <p className="text-xs font-bold text-white">{artistSongs.length}</p>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                    <p className="text-[10px] text-slate-400 uppercase font-mono">Streams</p>
                    <p className="text-xs font-bold text-cyan-400">{formatMetric(totalStreams)}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                  <span className="flex items-center gap-1">
                    <Radio className="w-3 h-3 text-cyan-400" />
                    {linkedChannels.length} Linked Channels
                  </span>
                  <span className="text-emerald-400 font-semibold uppercase text-[10px]">
                    {artist.status}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ADD ARTIST MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-purple-400" />
                Add Artist to Roster
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Artist Name / Stage Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Luna Sol"
                  className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-3 py-2 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Primary Genre *
                </label>
                <select
                  value={primaryGenre}
                  onChange={(e) => setPrimaryGenre(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-3 py-2 focus:outline-none focus:border-purple-500"
                >
                  {genres.map((g) => (
                    <option key={g.id} value={g.name}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Avatar / Photo URL
                </label>
                <input
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-3 py-2 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Artist Biography
                </label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Artist description, sound signature, and style..."
                  className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg p-3 focus:outline-none focus:border-purple-500"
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
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-500 text-white shadow-md shadow-purple-600/20 transition active:scale-95"
                >
                  Save Artist
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT ARTIST MODAL */}
      {editingArtist && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Edit className="w-4 h-4 text-purple-400" />
                Edit Artist: {editingArtist.name}
              </h3>
              <button
                onClick={() => setEditingArtist(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
                aria-label="Close edit modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Artist Name</label>
                <input
                  type="text"
                  required
                  value={editingArtist.name}
                  onChange={(e) => setEditingArtist({ ...editingArtist, name: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-3 py-2 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Bio</label>
                <textarea
                  rows={3}
                  value={editingArtist.bio}
                  onChange={(e) => setEditingArtist({ ...editingArtist, bio: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg p-3 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingArtist(null)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-500 text-white shadow-md shadow-purple-600/20 transition active:scale-95"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
