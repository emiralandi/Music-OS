import React, { useState } from 'react';
import { Layers, Plus, Folder, Trash2, X, Music, Check } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Genre } from '../../types';

export const GenreManager: React.FC = () => {
  const { genres, songs, activeOrgId, createGenre, deleteGenre } = useApp();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [bpmRange, setBpmRange] = useState('120-130 BPM');
  const [defaultDriveFolder, setDefaultDriveFolder] = useState('/MUSIC LIBRARY/');
  const [description, setDescription] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    await createGenre({
      name: name.trim(),
      slug: slug.trim() || name.trim().toLowerCase().replace(/\s+/g, '-'),
      bpmRange,
      defaultDriveFolder: defaultDriveFolder.trim(),
      description: description.trim() || 'Label genre category.',
      organizationId: activeOrgId,
      color: '#38bdf8',
    });

    setName('');
    setSlug('');
    setDescription('');
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-in fade-in">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 border border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Layers className="w-5 h-5 text-cyan-400" />
            <h2 className="text-xl font-bold text-white tracking-tight">Genre & Drive Folder Mapping</h2>
            <span className="text-xs font-mono text-cyan-300 px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/20">
              {genres.length} Configured Genres
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Define musical genre boundaries, BPM cadence guidelines, and target Google Drive sync folder destinations.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-lg shadow-cyan-500/20 transition active:scale-95 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Genre</span>
        </button>
      </div>

      {/* Genres Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {genres.map((genre) => {
          const genreSongs = songs.filter((s) => s.genreId === genre.id || s.genreName === genre.name);

          return (
            <div
              key={genre.id}
              className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 flex flex-col justify-between hover:border-slate-700 transition space-y-4 shadow-lg"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: genre.color || '#38bdf8' }}
                  />
                  <button
                    onClick={() => {
                      if (confirm(`Delete genre "${genre.name}"?`)) {
                        deleteGenre(genre.id);
                      }
                    }}
                    className="p-1 text-slate-500 hover:text-rose-400 rounded transition"
                    aria-label={`Delete ${genre.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <h3 className="font-bold text-base text-white">{genre.name}</h3>
                <p className="text-xs font-mono text-cyan-400 mt-0.5">{genre.bpmRange}</p>

                <p className="text-xs text-slate-400 mt-2 line-clamp-2 leading-relaxed">
                  {genre.description}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-800/80 space-y-2">
                <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-400 uppercase font-mono mb-1">
                    <Folder className="w-3 h-3 text-emerald-400" />
                    Target Drive Directory
                  </div>
                  <p className="font-mono text-xs text-slate-200 truncate">
                    {genre.defaultDriveFolder || `/MUSIC LIBRARY/${genre.slug.toUpperCase()}`}
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                  <span>Catalog Tracks</span>
                  <span className="font-bold text-white font-mono">{genreSongs.length}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ADD GENRE MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-cyan-400" />
                Register New Genre & Folder
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Genre Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!slug) setSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'));
                    if (defaultDriveFolder === '/MUSIC LIBRARY/') {
                      setDefaultDriveFolder(`/MUSIC LIBRARY/${e.target.value.toUpperCase()}`);
                    }
                  }}
                  placeholder="e.g. Ambient Chillout"
                  className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Slug</label>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="ambient-chillout"
                    className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">BPM Range</label>
                  <input
                    type="text"
                    value={bpmRange}
                    onChange={(e) => setBpmRange(e.target.value)}
                    placeholder="85-110 BPM"
                    className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Default Google Drive Folder Path
                </label>
                <input
                  type="text"
                  value={defaultDriveFolder}
                  onChange={(e) => setDefaultDriveFolder(e.target.value)}
                  placeholder="/MUSIC LIBRARY/AMBIENT"
                  className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500 font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Description</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Stylistic elements, arrangement traits, and target audience..."
                  className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg p-3 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-md shadow-cyan-500/20 transition active:scale-95"
                >
                  Register Genre
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
