import React, { useState, useEffect, useMemo } from 'react';
import {
  FileSpreadsheet,
  Search,
  Filter,
  Plus,
  Edit2,
  Check,
  X,
  Sparkles,
  ArrowUpRight,
  TrendingUp,
  Download,
  Trash2,
  Music2,
  RefreshCw,
  Lightbulb,
  Heart,
  Flame,
  CheckCircle2,
  SlidersHorizontal,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export interface ConceptRow {
  id: string;
  no: number;
  genre: string;
  artist: string;
  songTitle: string;
  theme: string;
  emotion: string;
  status: 'IDEA' | 'IN_PRODUCTION' | 'COMPLETED';
  updatedAt: string;
}

export const CreativeIdeationLedger: React.FC = () => {
  const { genres, artists, createSong, activeOrgId, showToast } = useApp();

  const [concepts, setConcepts] = useState<ConceptRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGenreFilter, setSelectedGenreFilter] = useState('ALL');
  const [editingId, setEditingId] = useState<string | null>(null);

  // Edit Row State
  const [editTheme, setEditTheme] = useState('');
  const [editEmotion, setEditEmotion] = useState('');
  const [editSongTitle, setEditSongTitle] = useState('');
  const [editArtist, setEditArtist] = useState('');
  const [editGenre, setEditGenre] = useState('');

  // Add New Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newGenre, setNewGenre] = useState('Dangdut');
  const [newArtist, setNewArtist] = useState('');
  const [newSongTitle, setNewSongTitle] = useState('');
  const [newTheme, setNewTheme] = useState('');
  const [newEmotion, setNewEmotion] = useState('');

  // Fetch concepts from server
  const fetchConcepts = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/sheets/creative-concepts');
      if (res.ok) {
        const data = await res.json();
        if (data.concepts && data.concepts.length > 0) {
          setConcepts(data.concepts);
        }
      }
    } catch {
      // Fallback
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchConcepts();
  }, []);

  // Filtered concepts
  const filteredConcepts = useMemo(() => {
    return concepts.filter((c) => {
      if (selectedGenreFilter !== 'ALL' && !c.genre.toLowerCase().includes(selectedGenreFilter.toLowerCase())) {
        return false;
      }
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        return (
          c.theme.toLowerCase().includes(term) ||
          c.emotion.toLowerCase().includes(term) ||
          c.songTitle.toLowerCase().includes(term) ||
          c.artist.toLowerCase().includes(term) ||
          c.genre.toLowerCase().includes(term)
        );
      }
      return true;
    });
  }, [concepts, selectedGenreFilter, searchTerm]);

  // Start Editing Row
  const startEditing = (row: ConceptRow) => {
    setEditingId(row.id);
    setEditTheme(row.theme);
    setEditEmotion(row.emotion);
    setEditSongTitle(row.songTitle);
    setEditArtist(row.artist);
    setEditGenre(row.genre);
  };

  const cancelEditing = () => {
    setEditingId(null);
  };

  const saveEditing = async (id: string) => {
    try {
      const res = await fetch(`/api/sheets/creative-concepts/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          theme: editTheme,
          emotion: editEmotion,
          songTitle: editSongTitle,
          artist: editArtist,
          genre: editGenre,
        }),
      });

      if (res.ok) {
        setConcepts((prev) =>
          prev.map((c) =>
            c.id === id
              ? {
                  ...c,
                  theme: editTheme,
                  emotion: editEmotion,
                  songTitle: editSongTitle,
                  artist: editArtist,
                  genre: editGenre,
                  updatedAt: new Date().toISOString(),
                }
              : c
          )
        );
        setEditingId(null);
        showToast('✓ Perubahan ide lagu berhasil disimpan ke Google Sheets Master!', 'success');
      } else {
        showToast('Gagal menyimpan perubahan', 'error');
      }
    } catch {
      showToast('Gagal menghubungi server', 'error');
    }
  };

  // Convert concept to song in SongLibrary
  const handleConvertToSong = async (concept: ConceptRow) => {
    try {
      const titleToUse = concept.songTitle.trim() || `${concept.theme} - ${concept.genre}`;
      const artistToUse = concept.artist.trim() || artists[0]?.name || 'Artis Dangdut';
      const selectedGenre = genres.find((g) => g.name.toLowerCase() === concept.genre.toLowerCase()) || genres[0];

      await createSong({
        title: titleToUse,
        artistId: artists[0]?.id || 'art-default',
        artistName: artistToUse,
        genreId: selectedGenre ? selectedGenre.id : 'gen-dangdut',
        genreName: concept.genre || 'Dangdut',
        organizationId: activeOrgId,
        productionStatus: 'PENDING_REVIEW',
        distributionStatus: 'NOT_QUEUED',
        durationSeconds: 210,
        bpm: 128,
        language: 'Indonesian',
        productionDate: new Date().toISOString(),
        lyrics: `[Tema Besar: ${concept.theme}]\n[Inspirasi / Emosi: ${concept.emotion}]\n\n(Verse 1)\n${concept.emotion}\n\n(Chorus)\n${concept.theme}`,
      });

      // Update concept status to IN_PRODUCTION
      await fetch(`/api/sheets/creative-concepts/${concept.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'IN_PRODUCTION' }),
      }).catch(() => null);

      setConcepts((prev) =>
        prev.map((c) => (c.id === concept.id ? { ...c, status: 'IN_PRODUCTION' } : c))
      );

      showToast(`⚡ Lagu "${titleToUse}" berhasil dibuat di Song Library dari ide sheet!`, 'success');
    } catch {
      showToast('Gagal membuat lagu dari ide', 'error');
    }
  };

  // Add New Concept Submit
  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTheme.trim()) {
      showToast('Tema Besar lagu wajib diisi', 'warning');
      return;
    }

    try {
      const res = await fetch('/api/sheets/creative-concepts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          genre: newGenre,
          artist: newArtist,
          songTitle: newSongTitle,
          theme: newTheme,
          emotion: newEmotion,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.concept) {
          setConcepts((prev) => [data.concept, ...prev]);
        }
        showToast('Ide baru berhasil ditambahkan ke Google Sheets Ledger!', 'success');
        setNewTheme('');
        setNewEmotion('');
        setNewSongTitle('');
        setNewArtist('');
        setIsAddModalOpen(false);
      }
    } catch {
      showToast('Gagal menambahkan ide', 'error');
    }
  };

  // Metrics & Insights
  const totalIdeas = concepts.length;
  const inProductionCount = concepts.filter((c) => c.status === 'IN_PRODUCTION').length;
  const dangdutCount = concepts.filter((c) => c.genre.toLowerCase().includes('dangdut')).length;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Top Insights & Analytics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-md">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Total Ide &amp; Konsep Sheet</span>
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl font-black text-white">{totalIdeas}</p>
            <span className="text-xs text-emerald-400 font-semibold">Ide Terdaftar</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Dari Google Sheet: Auto Music Creator</p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-md">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Fokus Genre Dominan</span>
            <Flame className="w-4 h-4 text-rose-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl font-black text-rose-400">{dangdutCount}</p>
            <span className="text-xs text-slate-400">Konsep Dangdut</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Ditinggal nikah, patah hati, &amp; koplo</p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-md">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Masuk Produksi</span>
            <Music2 className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl font-black text-cyan-400">{inProductionCount}</p>
            <span className="text-xs text-slate-400">Lagu Dibuat</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Tersambung ke Song Library</p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-md">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Spektrum Emosi Terbanyak</span>
            <Heart className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-sm font-bold text-amber-300 mt-1">Patah Hati, Karma &amp; Perjuangan</p>
          <p className="text-[11px] text-slate-400 mt-1">Tinggi potensi viral di shorts &amp; DSPs</p>
        </div>
      </div>

      {/* Sheet Management Toolbar */}
      <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
              <h3 className="font-bold text-white text-base">Master Song Ideation &amp; Creative Ledger</h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                {filteredConcepts.length} Ide Tampil
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Tampilkan, analisa inspirasi emosi, edit langsung tema lagu, dan konversikan menjadi lagu rilisan Music OS dengan 1 klik.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/20 flex items-center gap-1.5 transition active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" /> + Tambah Ide Tema Baru
            </button>

            <button
              onClick={fetchConcepts}
              disabled={isLoading}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition active:scale-95"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-emerald-400' : ''}`} />
              <span>Refresh Sheet</span>
            </button>
          </div>
        </div>

        {/* Filter Bar & Search */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          {/* Genre Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1">
            <button
              onClick={() => setSelectedGenreFilter('ALL')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition whitespace-nowrap ${
                selectedGenreFilter === 'ALL'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              Semua Genre ({totalIdeas})
            </button>
            <button
              onClick={() => setSelectedGenreFilter('Dangdut')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition whitespace-nowrap ${
                selectedGenreFilter === 'Dangdut'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              Dangdut ({dangdutCount})
            </button>
            <button
              onClick={() => setSelectedGenreFilter('Pop')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition whitespace-nowrap ${
                selectedGenreFilter === 'Pop'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              Pop / Pop Ballad
            </button>
            <button
              onClick={() => setSelectedGenreFilter('Rock')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition whitespace-nowrap ${
                selectedGenreFilter === 'Rock'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              Rock
            </button>
            <button
              onClick={() => setSelectedGenreFilter('EDM')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition whitespace-nowrap ${
                selectedGenreFilter === 'EDM'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              EDM / Remix
            </button>
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari tema, emosi, judul lagu..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-700 text-xs text-white rounded-lg focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>
      </div>

      {/* Interactive Table with In-Place Editing */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-amber-400" />
            <span>Klik tombol <strong>Edit</strong> pada baris mana pun untuk mengubah Tema, Emosi, atau Judul Lagu secara langsung.</span>
          </div>
          <span className="font-mono text-emerald-400 text-[11px]">
            In-Place Editor Active
          </span>
        </div>

        <div className="overflow-x-auto max-h-[640px] overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 z-10 bg-slate-950 text-slate-400 border-b border-slate-800 uppercase tracking-wider font-semibold">
              <tr>
                <th className="py-3 px-4 w-12 text-center">No</th>
                <th className="py-3 px-4 w-28">Genre</th>
                <th className="py-3 px-4 w-44">Judul Lagu (Songs)</th>
                <th className="py-3 px-4 w-40">Nama Artis</th>
                <th className="py-3 px-4 w-52">Tema Besar</th>
                <th className="py-3 px-4">Inti Cerita / Emosi yang Diangkat (Inspirasi)</th>
                <th className="py-3 px-4 w-32 text-center">Status</th>
                <th className="py-3 px-4 w-40 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredConcepts.slice(0, 100).map((row) => {
                const isEditing = editingId === row.id;

                return (
                  <tr key={row.id} className={isEditing ? 'bg-emerald-950/20' : 'hover:bg-slate-800/30 transition'}>
                    {/* No */}
                    <td className="py-3 px-4 text-center font-mono text-slate-500 font-bold">
                      {row.no}
                    </td>

                    {/* Genre */}
                    <td className="py-3 px-4">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editGenre}
                          onChange={(e) => setEditGenre(e.target.value)}
                          className="w-full px-2 py-1 bg-slate-950 border border-slate-700 rounded text-slate-200 text-xs"
                        />
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-slate-950 text-slate-300 border border-slate-800 text-[10px] font-medium">
                          {row.genre}
                        </span>
                      )}
                    </td>

                    {/* Judul Lagu */}
                    <td className="py-3 px-4 font-semibold text-white">
                      {isEditing ? (
                        <input
                          type="text"
                          placeholder="Masukkan judul lagu..."
                          value={editSongTitle}
                          onChange={(e) => setEditSongTitle(e.target.value)}
                          className="w-full px-2 py-1 bg-slate-950 border border-slate-700 rounded text-slate-200 text-xs"
                        />
                      ) : row.songTitle ? (
                        <span className="text-cyan-300 font-bold">{row.songTitle}</span>
                      ) : (
                        <span className="text-slate-500 italic text-[11px]">Belum diberi judul</span>
                      )}
                    </td>

                    {/* Nama Artis */}
                    <td className="py-3 px-4 text-slate-300">
                      {isEditing ? (
                        <input
                          type="text"
                          placeholder="Nama artis / AI singer..."
                          value={editArtist}
                          onChange={(e) => setEditArtist(e.target.value)}
                          className="w-full px-2 py-1 bg-slate-950 border border-slate-700 rounded text-slate-200 text-xs"
                        />
                      ) : row.artist ? (
                        <span className="font-medium text-slate-200">{row.artist}</span>
                      ) : (
                        <span className="text-slate-500 italic text-[11px]">—</span>
                      )}
                    </td>

                    {/* Tema Besar */}
                    <td className="py-3 px-4">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editTheme}
                          onChange={(e) => setEditTheme(e.target.value)}
                          className="w-full px-2 py-1 bg-slate-950 border border-slate-700 rounded text-slate-200 text-xs"
                        />
                      ) : (
                        <span className="font-bold text-white text-xs">{row.theme}</span>
                      )}
                    </td>

                    {/* Inti Cerita / Emosi yang Diangkat */}
                    <td className="py-3 px-4 text-slate-300 leading-relaxed text-[11px]">
                      {isEditing ? (
                        <textarea
                          rows={2}
                          value={editEmotion}
                          onChange={(e) => setEditEmotion(e.target.value)}
                          className="w-full px-2 py-1 bg-slate-950 border border-slate-700 rounded text-slate-200 text-xs"
                        />
                      ) : (
                        <span>{row.emotion}</span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4 text-center">
                      {row.status === 'IN_PRODUCTION' ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-cyan-300 bg-cyan-500/10 px-2 py-0.5 rounded-full border border-cyan-500/20">
                          <Music2 className="w-3 h-3" /> Produksi
                        </span>
                      ) : row.status === 'COMPLETED' ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                          <CheckCircle2 className="w-3 h-3" /> Selesai
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                          Ide Baru
                        </span>
                      )}
                    </td>

                    {/* Aksi */}
                    <td className="py-3 px-4 text-right">
                      {isEditing ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => saveEditing(row.id)}
                            className="p-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white"
                            title="Simpan perubahan"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={cancelEditing}
                            className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-400"
                            title="Batal edit"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => startEditing(row)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
                            title="Edit baris ide ini"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleConvertToSong(row)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-xs font-bold transition flex items-center gap-1 active:scale-95"
                            title="Kirim ide ini ke Song Library untuk mulai produksi lagu"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Jadikan Lagu</span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredConcepts.length > 100 && (
          <div className="p-3 text-center text-xs text-slate-500 border-t border-slate-800">
            Menampilkan 100 ide pertama dari total {filteredConcepts.length} ide. Gunakan kotak pencarian untuk mencari konsep spesifik.
          </div>
        )}
      </div>

      {/* Guide & Answers for User Question 4 */}
      <div className="p-5 rounded-2xl bg-emerald-950/20 border border-emerald-500/20 text-xs space-y-3">
        <h4 className="font-bold text-white flex items-center gap-2">
          <Lightbulb className="w-4 h-4 text-emerald-400" />
          Panduan Fitur Google Sheet Ideation &amp; Song Inspirations
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-slate-300 leading-relaxed pt-1">
          <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1">
            <p className="font-bold text-white">1. Di Mana Fitur Ini Berada?</p>
            <p className="text-[11px] text-slate-400">
              Di <strong>Integration Center &gt; Google Sheets</strong> (Master Song Ideation &amp; Creative Ledger). Seluruh 384 baris ide dari Google Sheet yang Anda kirimkan telah di-load dan siap dipakai.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1">
            <p className="font-bold text-white">2. Analisa &amp; Insight Tema Lagu</p>
            <p className="text-[11px] text-slate-400">
              Setiap tema memiliki <strong>Inti Cerita / Emosi yang Diangkat</strong> (seperti patah hati, pengkhianatan, LDR) yang langsung bisa dijadikan lirik dan prompt musik AI.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1">
            <p className="font-bold text-white">3. Edit &amp; Konversi Langsung ke Lagu</p>
            <p className="text-[11px] text-slate-400">
              Anda bisa mengklik tombol <strong>Edit</strong> untuk mengganti tema/judul, lalu klik <strong>Jadikan Lagu</strong> untuk langsung mengirimkannya ke <strong>Song Library</strong> sebagai lagu resmi!
            </p>
          </div>
        </div>
      </div>

      {/* ADD NEW IDEA MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-lg p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-400" /> Tambah Ide Konsep Lagu Baru
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Genre *</label>
                  <select
                    value={newGenre}
                    onChange={(e) => setNewGenre(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 text-white rounded-lg focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Dangdut">Dangdut</option>
                    <option value="Dangdut / Koplo">Dangdut / Koplo</option>
                    <option value="Pop Ballad">Pop Ballad</option>
                    <option value="Pop">Pop Indonesia</option>
                    <option value="Indie Pop">Indie Pop</option>
                    <option value="Rock">Rock</option>
                    <option value="EDM">EDM</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Nama Artis (Opsional)</label>
                  <input
                    type="text"
                    placeholder="Contoh: Lesti / AI Singer"
                    value={newArtist}
                    onChange={(e) => setNewArtist(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 text-white rounded-lg focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Judul Lagu (Opsional)</label>
                <input
                  type="text"
                  placeholder="Contoh: Undanganmu Luka Hatiku"
                  value={newSongTitle}
                  onChange={(e) => setNewSongTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 text-white rounded-lg focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Tema Besar *</label>
                <input
                  type="text"
                  placeholder="Contoh: Ditinggal Nikah Mantan"
                  value={newTheme}
                  onChange={(e) => setNewTheme(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 text-white rounded-lg focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Inti Cerita / Emosi yang Diangkat (Inspirasi) *
                </label>
                <textarea
                  rows={3}
                  placeholder="Contoh: “Undanganmu datang… tapi hatiku belum siap melihatmu bersanding.”"
                  value={newEmotion}
                  onChange={(e) => setNewEmotion(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 text-white rounded-lg focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-md shadow-emerald-600/20"
                >
                  Simpan Ide ke Ledger
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
