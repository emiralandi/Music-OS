import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ShieldCheck,
  UserPlus,
  Shield,
  CheckCircle,
  X,
  Mail,
  Lock,
  History,
  Save,
  Check,
  RefreshCw,
  Search,
  CheckSquare,
  Square,
  Radio,
  Youtube,
  Globe2,
  Music,
  ListMusic,
  Disc3,
  FileMusic,
  Tags,
  Sparkles,
  Share2,
  CircleDollarSign,
  Cpu,
  AlertCircle,
  Award,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { UserProfile, UserRole } from '../../types';

interface RbacFeatureDef {
  key: string;
  label: string;
  desc: string;
}

interface RbacCategoryDef {
  category: string;
  icon: React.ReactNode;
  badge: string;
  features: RbacFeatureDef[];
}

const RBAC_FEATURE_CATALOG: RbacCategoryDef[] = [
  {
    category: 'Music OS Playlist Engine',
    icon: <ListMusic className="w-4 h-4 text-purple-400" />,
    badge: 'Playlist & Queue',
    features: [
      { key: 'playlist.view', label: 'Lihat Daftar Playlist', desc: 'Melihat playlist internal label, lagu tersimpan, dan metadata playlist' },
      { key: 'playlist.play', label: 'Putar Playlist / Video Player', desc: 'Memutar antrean lagu, continuous play, dan acak urutan lagu' },
      { key: 'playlist.create', label: 'Buat & Kelola Playlist Baru', desc: 'Menambah playlist baru, konfigurasi genre, dan tema warna gradien' },
      { key: 'playlist.delete', label: 'Hapus Playlist & Hapus Lagu', desc: 'Menghapus playlist label atau mengeluarkan lagu dari playlist' },
    ],
  },
  {
    category: 'YouTube Music Repertoire',
    icon: <Youtube className="w-4 h-4 text-red-400" />,
    badge: 'YouTube Live API',
    features: [
      { key: 'youtube.view_catalog', label: 'Katalog Video & Rilis Musik', desc: 'Melihat daftar video, judul lagu, ISRC, dan metrik YouTube channel' },
      { key: 'youtube.sorting_filter', label: 'Sorting & Filter Repertoire', desc: 'Mengurutkan views, watch time, retention %, CTR %, dan tanggal' },
      { key: 'youtube.open_link', label: 'Buka Video Langsung di YouTube', desc: 'Akses tautan eksternal langsung menuju pemutar youtube.com' },
      { key: 'youtube.auto_sync', label: 'Sinkronisasi Live YouTube Data API', desc: 'Melakukan penarikan data live real-time dari YouTube API v3' },
      { key: 'youtube.add_to_playlist', label: 'Tambah Trek YouTube ke Playlist', desc: 'Memasukkan video musik terpilih ke dalam Playlist Music OS' },
    ],
  },
  {
    category: 'Spotify for Artists Repertoire',
    icon: <Radio className="w-4 h-4 text-emerald-400" />,
    badge: 'Spotify API Live',
    features: [
      { key: 'spotify.view_tracks', label: 'Daftar Lagu (Tracks Repertoire)', desc: 'Melihat 12 lagu resmi Emir Andi, total streams, dan popularity' },
      { key: 'spotify.view_albums', label: 'Daftar Album & Single Resmi', desc: 'Melihat album studio, single, dan cover artwork beresolusi tinggi' },
      { key: 'spotify.view_playlists', label: 'Daftar Playlist Placement', desc: 'Melihat kurasi editorial, playlist algorithmic, dan total followers' },
      { key: 'spotify.open_link', label: 'Buka Musik Langsung di Spotify', desc: 'Akses tautan eksternal langsung menuju open.spotify.com' },
      { key: 'spotify.sync_catalog', label: 'Tarik Katalog Otomatis Spotify', desc: 'Sinkronisasi instan katalog lagu dari Spotify for Artists API' },
    ],
  },
  {
    category: 'YouTube Multi-Channel Hub',
    icon: <Globe2 className="w-4 h-4 text-cyan-400" />,
    badge: 'Multi-Channel',
    features: [
      { key: 'channels.view', label: 'Lihat Daftar Channel Terhubung', desc: 'Melihat @laguemirandi, @topdangdutindo, dan statistik gabungan' },
      { key: 'channels.add_oauth', label: 'Hubungkan Channel Baru (OAuth)', desc: 'Otorisasi channel YouTube baru ke ekosistem label Aura Records' },
      { key: 'channels.delete', label: 'Putuskan / Hapus Channel', desc: 'Menghapus channel YouTube dari pemantauan sistem label' },
      { key: 'channels.auto_refresh_config', label: 'Konfigurasi Auto-Refresh Live', desc: 'Mengatur timer penyegaran otomatis (5m, 15m, 30m, 1h)' },
      { key: 'channels.trend_chart', label: 'Grafik Tren Performa Channel', desc: 'Melihat perbandingan views dan pertumbuhan subscriber harian' },
      { key: 'channels.export_summary', label: 'Ekspor Ringkasan Metrik (CSV)', desc: 'Mengunduh laporan performa seluruh channel ke file CSV' },
    ],
  },
  {
    category: 'Creative Library & Ideation',
    icon: <FileMusic className="w-4 h-4 text-amber-400" />,
    badge: 'Google Drive Vault',
    features: [
      { key: 'library.view', label: 'Daftar Master Audio & Library', desc: 'Melihat katalog lagu di Google Drive Vault & status produksi' },
      { key: 'library.review_approve', label: 'Review & Approval Lagu', desc: 'Memberikan persetujuan trek (Approved / Review / Rejected)' },
      { key: 'library.download', label: 'Download Audio Master WAV/MP3', desc: 'Mengunduh aset master audio dari Google Drive' },
      { key: 'library.sheets_ideation', label: 'Master Creative Concepts Ledger', desc: 'Akses Google Sheets sinkronisasi ide lagu & prompt lirik' },
    ],
  },
  {
    category: 'Genre & Drive Folder Mapping',
    icon: <Tags className="w-4 h-4 text-indigo-400" />,
    badge: 'Directory Mapping',
    features: [
      { key: 'genres.view', label: 'Lihat Mapping Genre & BPM', desc: 'Melihat konfigurasi folder Drive spesifik per genre musik' },
      { key: 'genres.create', label: 'Tambah & Edit Mapping Genre', desc: 'Menentukan folder Drive khusus untuk genre baru' },
      { key: 'genres.delete', label: 'Hapus Pemetaan Genre', desc: 'Menghapus konfigurasi mapping genre musik' },
    ],
  },
  {
    category: 'Music Production & Artwork Studio',
    icon: <Sparkles className="w-4 h-4 text-pink-400" />,
    badge: 'Album Studio',
    features: [
      { key: 'production.album_builder', label: '10-Track Album Builder', desc: 'Menyusun paket 10 lagu untuk rilis kompilasi album' },
      { key: 'production.artwork_studio', label: 'Artwork Studio & Visuals', desc: 'Studio pembuatan cover artwork resmi album beresolusi tinggi' },
    ],
  },
  {
    category: 'Music Distribution & Delivery',
    icon: <Share2 className="w-4 h-4 text-blue-400" />,
    badge: 'DSP Delivery',
    features: [
      { key: 'distribution.view', label: 'Lihat Antrean Rilis Distribusi', desc: 'Melihat status rilis ke DSP (Spotify, Apple Music, YouTube Music)' },
      { key: 'distribution.validate', label: 'Validasi Metadata ISRC & UPC', desc: 'Pemeriksaan kepatuhan standar metadata musik internasional' },
      { key: 'distribution.queue', label: 'Kirim Antrean Distribusi DSP', desc: 'Memproses pengiriman batch album ke agregator' },
    ],
  },
  {
    category: 'Financial Repertoire & Recoupment',
    icon: <CircleDollarSign className="w-4 h-4 text-emerald-400" />,
    badge: 'Royalty & Recoupment',
    features: [
      { key: 'revenue.view', label: 'Laporan Finansial Royalti DSP', desc: 'Melihat gross revenue, net revenue, dan per-stream rate' },
      { key: 'revenue.upload_csv', label: 'Unggah CSV Laporan Royalti', desc: 'Memproses laporan statement royalti resmi dari distributor' },
      { key: 'revenue.recoupment', label: 'Recoupment Artis & Bagi Hasil', desc: 'Kalkulasi pengembalian modal produksi dan pembagian laba' },
    ],
  },
  {
    category: 'Integration Center',
    icon: <Cpu className="w-4 h-4 text-cyan-400" />,
    badge: 'API & Storage Hub',
    features: [
      { key: 'integrations.view', label: 'Status Integrasi Sistem', desc: 'Memantau kesehatan integrasi Google Drive, Sheets, & DSP' },
      { key: 'integrations.manage_drive', label: 'Konfigurasi Google Drive Vault', desc: 'Mengatur Root Folder ID (1l6__nnJLbGFRwgiQ3cEot73Rb_r3UtwM)' },
      { key: 'integrations.manage_sheets', label: 'Konfigurasi Google Sheets', desc: 'Mengatur sinkronisasi Master Creative Concepts Ledger' },
      { key: 'integrations.manage_oauth', label: 'Kelola API Key & OAuth Scopes', desc: 'Konfigurasi Google Cloud Client ID & Secret' },
    ],
  },
  {
    category: 'User Management & RBAC Engine',
    icon: <ShieldCheck className="w-4 h-4 text-purple-400" />,
    badge: 'Access Control',
    features: [
      { key: 'users.view', label: 'Lihat Anggota Tim Label', desc: 'Melihat akun terdaftar, peran, status, dan email tim' },
      { key: 'users.manage_roles', label: 'Ubah Hak Akses & Matrix RBAC', desc: 'Mengubah centang izin akses dan mengundang anggota baru' },
    ],
  },
];

const ROLES_ORDER: Array<{ key: UserRole; label: string; desc: string; color: string }> = [
  { key: 'super_admin', label: 'Super Admin', desc: 'Otoritas Tertinggi (emiralandi@gmail.com)', color: 'text-amber-400 border-amber-500/30 bg-amber-500/10' },
  { key: 'label_admin', label: 'Label Admin', desc: 'Manajemen Operasional Label', color: 'text-purple-400 border-purple-500/30 bg-purple-500/10' },
  { key: 'music_manager', label: 'Music Manager', desc: 'A&R, Kurasi Trek & Ideation', color: 'text-cyan-400 border-cyan-500/30 bg-cyan-500/10' },
  { key: 'distribution_manager', label: 'Distro Manager', desc: 'Album Builder & Pengiriman DSP', color: 'text-blue-400 border-blue-500/30 bg-blue-500/10' },
  { key: 'analyst', label: 'Analyst', desc: 'Pemantauan Metrik & Finansial', color: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' },
];

export const UserManager: React.FC = () => {
  const { userProfile, availableProfiles, switchProfileRole } = useAuth();
  const { auditLogs, showToast } = useApp();

  const [activeTab, setActiveTab] = useState<'users' | 'matrix' | 'audit'>('matrix');
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState<UserRole>('music_manager');

  // RBAC Matrix State
  const [permissions, setPermissions] = useState<Record<string, Record<string, boolean>>>({});
  const [isLoadingPermissions, setIsLoadingPermissions] = useState(true);
  const [isSavingPermissions, setIsSavingPermissions] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [searchFeatureTerm, setSearchFeatureTerm] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');

  // Fetch permissions from backend API
  const fetchPermissions = useCallback(async () => {
    setIsLoadingPermissions(true);
    try {
      const res = await fetch('/api/rbac/permissions');
      if (res.ok) {
        const data = await res.json();
        if (data.permissions) {
          setPermissions(data.permissions);
          setHasUnsavedChanges(false);
        }
      }
    } catch {
      showToast('Gagal memuat konfigurasi hak akses server', 'error');
    } finally {
      setIsLoadingPermissions(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchPermissions();
  }, [fetchPermissions]);

  // Toggle single permission for a role
  const handleTogglePermission = (role: UserRole, permKey: string) => {
    if (role === 'super_admin') {
      showToast('Hak akses Super Admin (emiralandi@gmail.com) dijamin 100% aktif dan tidak dapat dinonaktifkan!', 'warning');
      return;
    }

    setPermissions((prev) => {
      const rolePerms = { ...(prev[role] || {}) };
      const currentVal = !!rolePerms[permKey];
      rolePerms[permKey] = !currentVal;
      return {
        ...prev,
        [role]: rolePerms,
      };
    });
    setHasUnsavedChanges(true);
  };

  // Bulk toggle for a specific role
  const handleBulkToggleRole = (role: UserRole, targetValue: boolean) => {
    if (role === 'super_admin') {
      showToast('Super Admin selalu memiliki akses penuh 100%', 'info');
      return;
    }

    setPermissions((prev) => {
      const updatedRolePerms = { ...(prev[role] || {}) };
      RBAC_FEATURE_CATALOG.forEach((cat) => {
        cat.features.forEach((feat) => {
          updatedRolePerms[feat.key] = targetValue;
        });
      });
      return {
        ...prev,
        [role]: updatedRolePerms,
      };
    });
    setHasUnsavedChanges(true);
    showToast(
      targetValue
        ? `Semua fitur berhasil dicentang untuk role "${role.replace('_', ' ')}"`
        : `Semua fitur dinonaktifkan untuk role "${role.replace('_', ' ')}"`,
      'info'
    );
  };

  // Bulk toggle for an entire category across configurable roles
  const handleBulkToggleCategory = (categoryName: string, role: UserRole, targetValue: boolean) => {
    if (role === 'super_admin') return;

    const group = RBAC_FEATURE_CATALOG.find((c) => c.category === categoryName);
    if (!group) return;

    setPermissions((prev) => {
      const updatedRolePerms = { ...(prev[role] || {}) };
      group.features.forEach((feat) => {
        updatedRolePerms[feat.key] = targetValue;
      });
      return {
        ...prev,
        [role]: updatedRolePerms,
      };
    });
    setHasUnsavedChanges(true);
  };

  // Save permissions to server persistent storage
  const handleSavePermissions = async () => {
    setIsSavingPermissions(true);
    try {
      const res = await fetch('/api/rbac/permissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ permissions, bulkPermissions: permissions }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.permissions) {
          setPermissions(data.permissions);
          localStorage.setItem('musicos_rbac_permissions_v2', JSON.stringify(data.permissions));
        } else {
          localStorage.setItem('musicos_rbac_permissions_v2', JSON.stringify(permissions));
        }
        setHasUnsavedChanges(false);
        showToast('✓ Konfigurasi Hak Akses RBAC berhasil disimpan ke server disk & browser!', 'success');
      } else {
        const err = await res.json();
        showToast(err.error || 'Gagal menyimpan konfigurasi hak akses', 'error');
      }
    } catch {
      localStorage.setItem('musicos_rbac_permissions_v2', JSON.stringify(permissions));
      setHasUnsavedChanges(false);
      showToast('Hak akses disimpan di penyimpanan browser lokal', 'info');
    } finally {
      setIsSavingPermissions(false);
    }
  };

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;

    showToast(`Undangan terkirim ke ${inviteEmail} dengan role "${inviteRole}"`, 'success');
    setInviteEmail('');
    setInviteName('');
    setIsInviteModalOpen(false);
  };

  // Filtered categories and features
  const filteredCatalog = useMemo(() => {
    let catalog = RBAC_FEATURE_CATALOG;
    if (selectedCategoryFilter !== 'all') {
      catalog = catalog.filter((c) => c.category === selectedCategoryFilter);
    }
    if (searchFeatureTerm.trim()) {
      const q = searchFeatureTerm.toLowerCase();
      catalog = catalog
        .map((cat) => ({
          ...cat,
          features: cat.features.filter(
            (f) =>
              f.label.toLowerCase().includes(q) ||
              f.desc.toLowerCase().includes(q) ||
              f.key.toLowerCase().includes(q)
          ),
        }))
        .filter((cat) => cat.features.length > 0);
    }
    return catalog;
  }, [selectedCategoryFilter, searchFeatureTerm]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-in fade-in">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 border border-slate-800 shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ShieldCheck className="w-5 h-5 text-purple-400" />
            <h2 className="text-xl font-bold text-white tracking-tight">User Management & RBAC Permissions</h2>
            <span className="text-xs font-mono text-purple-300 px-2 py-0.5 rounded bg-purple-500/10 border border-purple-500/20">
              Interactive Matrix
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Kendali hak akses granular per fitur & sub-fitur untuk <span className="text-amber-300 font-semibold">Super Admin (emiralandi@gmail.com)</span>, Label Admin, Music Manager, Distribution Manager, dan Analyst.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Sub-tab pills */}
          <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-xl border border-slate-800">
            <button
              onClick={() => setActiveTab('matrix')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'matrix' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Matriks Hak Akses
            </button>
            <button
              onClick={() => setActiveTab('users')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'users' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Anggota Tim
            </button>
            <button
              onClick={() => setActiveTab('audit')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'audit' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Audit Log
            </button>
          </div>

          <button
            onClick={() => setIsInviteModalOpen(true)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-lg shadow-purple-600/20 transition active:scale-95"
          >
            <UserPlus className="w-4 h-4" />
            <span>Undang Anggota</span>
          </button>
        </div>
      </div>

      {/* TAB 1: INTERACTIVE RBAC MATRIX */}
      {activeTab === 'matrix' && (
        <div className="space-y-4">
          {/* Super Admin Priority Banner */}
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-start sm:items-center gap-3">
              <span className="p-2 rounded-lg bg-amber-500/20 text-amber-400 shrink-0">
                <Award className="w-5 h-5" />
              </span>
              <div>
                <span className="font-bold text-amber-300">Proteksi Penuh Super Admin (emiralandi@gmail.com):</span>
                <p className="text-slate-300 mt-0.5">
                  Sebagai pemilik dan pengelola utama ekosistem Music OS, Super Admin memiliki 100% hak akses penuh pada seluruh modul, fitur, dan sub-fitur yang tidak dapat dicabut. Anda dapat mengatur akses role lainnya di bawah ini.
                </p>
              </div>
            </div>

            {hasUnsavedChanges && (
              <button
                onClick={handleSavePermissions}
                disabled={isSavingPermissions}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-lg shadow-emerald-600/20 transition active:scale-95 shrink-0"
              >
                <Save className="w-4 h-4" />
                <span>{isSavingPermissions ? 'Menyimpan...' : '💾 Simpan Perubahan'}</span>
              </button>
            )}
          </div>

          {/* Controls Bar: Search, Category Filter, and Save */}
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-md">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              {/* Search */}
              <div className="relative min-w-[240px] flex-1 max-w-xs">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={searchFeatureTerm}
                  onChange={(e) => setSearchFeatureTerm(e.target.value)}
                  placeholder="Cari fitur / sub-fitur..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
                />
                {searchFeatureTerm && (
                  <button
                    onClick={() => setSearchFeatureTerm('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Category Filter */}
              <select
                value={selectedCategoryFilter}
                onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-purple-500"
              >
                <option value="all">Semua Kategori Modul ({RBAC_FEATURE_CATALOG.length})</option>
                {RBAC_FEATURE_CATALOG.map((cat) => (
                  <option key={cat.category} value={cat.category}>
                    {cat.category}
                  </option>
                ))}
              </select>

              <button
                onClick={fetchPermissions}
                disabled={isLoadingPermissions}
                className="p-1.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-white transition"
                title="Muat Ulang Konfigurasi Server"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingPermissions ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleSavePermissions}
                disabled={isSavingPermissions}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs shadow-lg shadow-emerald-600/20 transition active:scale-95"
              >
                <Save className="w-4 h-4" />
                <span>{isSavingPermissions ? 'Menyimpan...' : '💾 Simpan Perubahan Hak Akses'}</span>
              </button>
            </div>
          </div>

          {/* Interactive Checklist Matrix Table */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950 text-slate-400 uppercase tracking-wider font-semibold">
                    <th className="py-3.5 px-4 min-w-[280px]">Fitur & Sub-Fitur Music OS</th>
                    {ROLES_ORDER.map((role) => (
                      <th key={role.key} className="py-3 px-3 text-center min-w-[130px]">
                        <div className="flex flex-col items-center gap-1">
                          <span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${role.color}`}>
                            {role.label}
                          </span>
                          <span className="text-[9px] text-slate-500 normal-case font-mono">{role.desc}</span>
                          {/* Quick Role Actions */}
                          {role.key !== 'super_admin' ? (
                            <div className="flex items-center gap-1 mt-1 text-[10px]">
                              <button
                                onClick={() => handleBulkToggleRole(role.key, true)}
                                className="text-cyan-400 hover:underline px-1 py-0.5"
                                title="Centang semua fitur untuk role ini"
                              >
                                Pilih Semua
                              </button>
                              <span className="text-slate-600">|</span>
                              <button
                                onClick={() => handleBulkToggleRole(role.key, false)}
                                className="text-slate-400 hover:underline px-1 py-0.5"
                                title="Hapus centang semua fitur untuk role ini"
                              >
                                Kosongkan
                              </button>
                            </div>
                          ) : (
                            <span className="text-[10px] text-amber-400 font-bold mt-1">100% Locked</span>
                          )}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredCatalog.map((catGroup) => (
                    <React.Fragment key={catGroup.category}>
                      {/* Category Header Row */}
                      <tr className="bg-slate-950/80 border-t border-b border-slate-800">
                        <td colSpan={6} className="py-2.5 px-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              {catGroup.icon}
                              <span className="font-bold text-white text-xs tracking-wide">
                                {catGroup.category}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">
                                {catGroup.badge}
                              </span>
                              <span className="text-slate-500 text-[11px]">
                                ({catGroup.features.length} sub-fitur)
                              </span>
                            </div>

                            {/* Quick Category Toggle for Non-Super-Admin */}
                            <div className="hidden sm:flex items-center gap-2 text-[10px] text-slate-400">
                              <span>Aktifkan kategori ini:</span>
                              {ROLES_ORDER.filter((r) => r.key !== 'super_admin').map((r) => (
                                <button
                                  key={r.key}
                                  onClick={() => handleBulkToggleCategory(catGroup.category, r.key, true)}
                                  className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 transition"
                                  title={`Aktifkan semua fitur kategori ini untuk ${r.label}`}
                                >
                                  +{r.label.split(' ')[0]}
                                </button>
                              ))}
                            </div>
                          </div>
                        </td>
                      </tr>

                      {/* Feature Checklist Rows */}
                      {catGroup.features.map((feat) => (
                        <tr key={feat.key} className="hover:bg-slate-800/30 transition">
                          <td className="py-3 px-4">
                            <div>
                              <div className="font-semibold text-white text-xs">{feat.label}</div>
                              <div className="text-[11px] text-slate-400">{feat.desc}</div>
                              <div className="text-[10px] text-slate-600 font-mono mt-0.5">{feat.key}</div>
                            </div>
                          </td>

                          {ROLES_ORDER.map((role) => {
                            const isSuperAdmin = role.key === 'super_admin';
                            const isChecked = isSuperAdmin ? true : !!permissions[role.key]?.[feat.key];

                            return (
                              <td key={role.key} className="py-3 px-3 text-center align-middle">
                                {isSuperAdmin ? (
                                  <div
                                    className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-400 cursor-not-allowed"
                                    title="Super Admin selalu memiliki akses penuh pada fitur ini (Non-revocable)"
                                  >
                                    <Check className="w-4 h-4 stroke-[3]" />
                                  </div>
                                ) : (
                                  <button
                                    onClick={() => handleTogglePermission(role.key, feat.key)}
                                    className={`inline-flex items-center justify-center w-7 h-7 rounded-lg border transition active:scale-95 ${
                                      isChecked
                                        ? 'bg-purple-600/30 border-purple-500 text-purple-300 hover:bg-purple-600/50'
                                        : 'bg-slate-950 border-slate-700/80 text-slate-600 hover:border-slate-500'
                                    }`}
                                    title={`Klik untuk ${isChecked ? 'menonaktifkan' : 'mengaktifkan'} akses "${feat.label}" bagi ${role.label}`}
                                  >
                                    {isChecked ? (
                                      <CheckSquare className="w-4 h-4 text-purple-400" />
                                    ) : (
                                      <Square className="w-4 h-4 text-slate-600" />
                                    )}
                                  </button>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Bottom Action Footer */}
            <div className="p-4 bg-slate-950 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-slate-400 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-400" />
                <span>
                  Perubahan hak akses langsung dipetakan ke sistem otentikasi role server dan tersimpan secara permanen di file konfigurasi.
                </span>
              </div>
              <button
                onClick={handleSavePermissions}
                disabled={isSavingPermissions}
                className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs shadow-lg shadow-emerald-600/20 transition active:scale-95"
              >
                <Save className="w-4 h-4" />
                <span>{isSavingPermissions ? 'Menyimpan...' : '💾 Simpan Perubahan Hak Akses'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: USERS LIST */}
      {activeTab === 'users' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden shadow-xl">
          <div className="p-4 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-white text-sm">Daftar Anggota Tim & Akun Label</h3>
              <p className="text-xs text-slate-400">Total {availableProfiles.length} profil pengguna terdaftar di sistem Aura Records</p>
            </div>
            <span className="text-xs font-mono text-cyan-400 px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800">
              Aktif: {userProfile.displayName} ({userProfile.role})
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/60 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 pl-4">Member</th>
                  <th className="py-3.5">Email</th>
                  <th className="py-3.5">Assigned Role</th>
                  <th className="py-3.5">Status</th>
                  <th className="py-3.5 text-right pr-4">Active Switch</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {availableProfiles.map((user) => {
                  const isCurrent = userProfile.role === user.role;
                  return (
                    <tr key={user.id} className="hover:bg-slate-800/30 transition">
                      <td className="py-3.5 pl-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={
                              user.avatarUrl ||
                              'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&q=80'
                            }
                            alt={user.displayName}
                            className="w-8 h-8 rounded-full object-cover border border-slate-700"
                          />
                          <div>
                            <p className="font-bold text-white text-xs">{user.displayName}</p>
                            <span className="text-[10px] text-slate-400 font-mono">
                              ID: {user.id}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 font-mono text-slate-300">{user.email}</td>

                      <td className="py-3.5">
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 uppercase">
                          {user.role.replace('_', ' ')}
                        </span>
                      </td>

                      <td className="py-3.5">
                        <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" />
                          {user.status}
                        </span>
                      </td>

                      <td className="py-3.5 pr-4 text-right">
                        <button
                          onClick={() => switchProfileRole(user.role)}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                            isCurrent
                              ? 'bg-purple-600 text-white shadow-sm'
                              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          {isCurrent ? 'Active Persona' : 'Test Persona'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: AUDIT LOG */}
      {activeTab === 'audit' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden shadow-xl p-5 space-y-4">
          <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                <History className="w-4 h-4 text-cyan-400" />
                Catatan Aktivitas & Keamanan RBAC
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Riwayat perubahan hak akses dan aksi krusial pengguna di platform
              </p>
            </div>
            <span className="text-xs font-mono text-slate-400 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800">
              {auditLogs.length} Aktivitas
            </span>
          </div>

          <div className="space-y-2">
            {auditLogs.length > 0 ? (
              auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-2 h-2 rounded-full bg-cyan-400 shrink-0" />
                    <div>
                      <span className="font-bold text-white">{log.action}</span>
                      <span className="text-slate-400 ml-2">{log.details}</span>
                    </div>
                  </div>
                  <div className="text-right text-slate-500 font-mono text-[11px] shrink-0">
                    <div>{log.userEmail}</div>
                    <div>{new Date(log.timestamp).toLocaleTimeString()}</div>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-xs text-slate-500">
                Belum ada aktivitas audit log baru yang tercatat.
              </div>
            )}
          </div>
        </div>
      )}

      {/* INVITE MODAL */}
      {isInviteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-purple-400" />
                Undang Anggota Tim
              </h3>
              <button
                onClick={() => setIsInviteModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleInvite} className="p-6 space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="e.g. Maya Lin"
                  className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-3 py-2 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Email Google Workspace / Akun Label *
                </label>
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="name@auramusic.com"
                  className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-3 py-2 focus:outline-none focus:border-purple-500 font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Penetapan Role *
                </label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as UserRole)}
                  className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-3 py-2 focus:outline-none focus:border-purple-500"
                >
                  <option value="super_admin">Super Admin (Akses Penuh 100%)</option>
                  <option value="label_admin">Label Admin</option>
                  <option value="music_manager">Music Manager (A&R / Approval Lagu)</option>
                  <option value="distribution_manager">Distribution Manager (Album Builder)</option>
                  <option value="analyst">Analyst (Metrik & Finansial)</option>
                </select>
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsInviteModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-500 text-white shadow-md shadow-purple-600/20 transition active:scale-95"
                >
                  Kirim Undangan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
