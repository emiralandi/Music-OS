import React from 'react';
import {
  LayoutDashboard,
  Music2,
  Disc3,
  Users2,
  Radio,
  Share2,
  Cpu,
  Layers,
  ShieldCheck,
  Database,
  CheckCircle2,
  Building2,
  ChevronDown,
  Sparkles,
  Palette,
  Send,
  Compass,
  DollarSign,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';

export type NavTab =
  | 'dashboard'
  | 'songs'
  | 'albums'
  | 'artwork'
  | 'distribution'
  | 'analytics'
  | 'revenue'
  | 'artists'
  | 'genres'
  | 'channels'
  | 'integrations'
  | 'automation'
  | 'users'
  | 'schema'
  | 'checklist';


interface SidebarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  isOpenMobile,
  onCloseMobile,
}) => {
  const { organizations, activeOrgId, setActiveOrgId, activeOrg, songs, automationJobs } = useApp();
  const { userProfile } = useAuth();

  const pendingSongsCount = songs.filter((s) => s.productionStatus === 'PENDING_REVIEW').length;
  const runningJobsCount = automationJobs.filter((j) => j.status === 'RUNNING').length;

  const navGroups = [
    {
      title: 'OVERVIEW',
      items: [
        {
          id: 'dashboard' as NavTab,
          label: 'Executive Dashboard',
          icon: LayoutDashboard,
          badge: null,
        },
      ],
    },
    {
      title: 'MUSIC PRODUCTION',
      items: [
        {
          id: 'songs' as NavTab,
          label: 'Song Library',
          icon: Music2,
          badge: pendingSongsCount > 0 ? `${pendingSongsCount} pending` : null,
          badgeColor: 'bg-amber-500/20 text-amber-300 border border-amber-500/30',
        },
        {
          id: 'albums' as NavTab,
          label: 'Album Builder (10x)',
          icon: Disc3,
          badge: 'Auto',
          badgeColor: 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30',
        },
        {
          id: 'artwork' as NavTab,
          label: 'AI Artwork Studio',
          icon: Palette,
          badge: '3000px',
          badgeColor: 'bg-purple-500/20 text-purple-300 border border-purple-500/30',
        },
        {
          id: 'distribution' as NavTab,
          label: 'DistroKid Center',
          icon: Send,
          badge: 'Distro',
          badgeColor: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
        },
      ],
    },
    {
      title: 'ANALYTICS & REVENUE',
      items: [
        {
          id: 'analytics' as NavTab,
          label: 'Platform APIs (YT & Spotify)',
          icon: Compass,
          badge: 'OAuth',
          badgeColor: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
        },
        {
          id: 'revenue' as NavTab,
          label: 'Revenue Intelligence',
          icon: DollarSign,
          badge: 'CSV',
          badgeColor: 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30',
        },
      ],
    },
    {
      title: 'ROSTER & CATALOG',
      items: [
        {
          id: 'artists' as NavTab,
          label: 'Artists',
          icon: Users2,
          badge: null,
        },
        {
          id: 'genres' as NavTab,
          label: 'Genres & Folders',
          icon: Layers,
          badge: null,
        },
        {
          id: 'channels' as NavTab,
          label: 'Channels & Socials',
          icon: Radio,
          badge: null,
        },
      ],
    },
    {
      title: 'INTEGRATIONS & PIPELINES',
      items: [
        {
          id: 'integrations' as NavTab,
          label: 'Integration Center',
          icon: Share2,
          badge: 'Drive / Sheets',
          badgeColor: 'bg-blue-500/20 text-blue-300 border border-blue-500/30',
        },
        {
          id: 'automation' as NavTab,
          label: 'Automation Center',
          icon: Cpu,
          badge: runningJobsCount > 0 ? `${runningJobsCount} active` : 'n8n',
          badgeColor: 'bg-purple-500/20 text-purple-300 border border-purple-500/30',
        },
      ],
    },
    {
      title: 'ADMINISTRATION & SPECS',
      items: [
        {
          id: 'users' as NavTab,
          label: 'Users & Roles (RBAC)',
          icon: ShieldCheck,
          badge: null,
        },
        {
          id: 'schema' as NavTab,
          label: 'Database Schema',
          icon: Database,
          badge: null,
        },
        {
          id: 'checklist' as NavTab,
          label: 'Phase 1 Checklist',
          icon: CheckCircle2,
          badge: '100%',
          badgeColor: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
        },
      ],
    },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-72 bg-slate-950/95 border-r border-slate-800/80 flex flex-col transition-transform duration-300 lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* App Branding */}
        <div className="p-5 border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-cyan-500 to-purple-600 p-0.5 shadow-lg shadow-cyan-500/20 flex items-center justify-center">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                <Music2 className="w-5 h-5 text-cyan-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-black text-lg tracking-wider text-white">MUSIC OS</h1>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                  v1.0
                </span>
              </div>
              <p className="text-[11px] text-slate-400 tracking-tight font-medium">
                CREATE • DISTRIBUTE • PREDICT
              </p>
            </div>
          </div>

          {/* Organization Switcher */}
          <div className="mt-4">
            <label className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase mb-1.5 block">
              Active Organization
            </label>
            <div className="relative">
              <select
                value={activeOrgId}
                onChange={(e) => setActiveOrgId(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700/80 text-slate-200 text-xs rounded-lg px-3 py-2 pr-8 appearance-none focus:outline-none focus:border-cyan-500 transition"
                aria-label="Select Active Music Organization"
              >
                {organizations.map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.name} ({org.code})
                  </option>
                ))}
              </select>
              <Building2 className="w-4 h-4 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Navigation List */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6 scrollbar-thin scrollbar-thumb-slate-800">
          {navGroups.map((group) => (
            <div key={group.title}>
              <p className="text-[10px] font-bold tracking-wider text-slate-400 px-3 mb-2 uppercase">
                {group.title}
              </p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        onSelectTab(item.id);
                        onCloseMobile();
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition ${
                        isActive
                          ? 'bg-gradient-to-r from-cyan-500/15 to-blue-500/10 text-cyan-300 border border-cyan-500/30 shadow-sm'
                          : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/60'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
                        <span className="truncate">{item.label}</span>
                      </div>
                      {item.badge && (
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full shrink-0 ${
                            item.badgeColor || 'bg-slate-800 text-slate-300 border border-slate-700'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Active User Footer Card */}
        <div className="p-3 border-t border-slate-800/80 bg-slate-950/60">
          <div className="flex items-center gap-3 p-2 rounded-lg bg-slate-900/60 border border-slate-800/80">
            <img
              src={userProfile.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&q=80'}
              alt={userProfile.displayName}
              className="w-8 h-8 rounded-full border border-slate-700 shrink-0 object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">{userProfile.displayName}</p>
              <div className="flex items-center gap-1.5">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                <p className="text-[10px] text-cyan-400 uppercase font-mono tracking-tight truncate">
                  {userProfile.role.replace('_', ' ')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
