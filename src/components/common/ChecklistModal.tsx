import React from 'react';
import { CheckCircle2, Clock, CircleDot, ArrowRight, ShieldCheck, Cpu, Database, Disc } from 'lucide-react';

export const ChecklistModal: React.FC = () => {
  const priority1Deliverables = [
    { title: 'A. Complete responsive application shell', status: 'completed', desc: 'Dark navy/charcoal UI, responsive sidebar, persistent audio player bar' },
    { title: 'B. Professional executive dashboard', status: 'completed', desc: 'Real KPI cards, production velocity, AI viral radar, upcoming release tracking' },
    { title: 'C. Sidebar navigation containing all planned modules', status: 'completed', desc: 'Roster, Song Library, Album Builder, Integrations, Automations, Users' },
    { title: 'D. Firebase Authentication integration', status: 'completed', desc: 'Google Sign-In popup with persona role switcher for 5 RBAC roles' },
    { title: 'E. Firestore database integration', status: 'completed', desc: 'Provisioned Cloud Firestore with zero-trust security rules and deployed blueprint' },
    { title: 'F. Organization management', status: 'completed', desc: 'Multi-label isolation with active organization context switching' },
    { title: 'G. Artist management', status: 'completed', desc: 'Roster CRUD, stage names, bios, genre associations, and channel linkages' },
    { title: 'H. Genre management', status: 'completed', desc: 'Genre CRUD with BPM range guidelines and Google Drive folder associations' },
    { title: 'I. Channel management', status: 'completed', desc: 'Multi-platform channel manager (YouTube, Spotify, TikTok, Instagram)' },
    { title: 'J. Song Library with real CRUD functionality', status: 'completed', desc: 'Search, multi-filter, audio preview playback, lyrics viewer, status management' },
    { title: 'K. Integration Center interface', status: 'completed', desc: 'Google Drive folder hierarchy configuration, Sheets column mapper, sync status' },
    { title: 'L. Automation Center', status: 'completed', desc: 'n8n webhook triggers (song.created, song.approved, etc.), idempotency logging' },
    { title: 'M. User and role management', status: 'completed', desc: 'RBAC: Super Admin, Label Admin, Music Manager, Distribution Manager, Analyst' },
    { title: 'N. Initial database schema documentation', status: 'completed', desc: 'Interactive collection and document field reference' },
    { title: 'O. Development progress checklist', status: 'completed', desc: 'Full development verification tracker across all project phases' },
    { title: 'P. DistroKid Distribution Center', status: 'completed', desc: 'Assisted submission workflow, 8-stage pipeline stepper, ISRC/UPC barcode engine, Super Admin sign-off, DDEX manifest' },
    { title: 'Q. AI Artwork Studio (3000×3000px)', status: 'completed', desc: 'Generative prompt engine, 5 genre style presets, 3D vinyl sleeve mockup, DistroKid spec audit, album attachment' },
    { title: 'R. Direct Platform APIs (YouTube & Spotify)', status: 'completed', desc: 'YouTube Analytics API v2 & Spotify for Artists OAuth data ingestion, Fan Study segmentation, and demographic reach' },
    { title: 'S. Revenue Intelligence & Royalty Auditor', status: 'completed', desc: 'DistroKid CSV statement parsing, net label profit analysis, master vs artist splits, and advance recoupment tracker' },
  ];

  const futurePhases = [
    {
      phase: 'Priority 1: Core Operations (ACTIVE)',
      items: [
        '✓ Complete responsive application shell',
        '✓ Song Library & Persistent Audio Player',
        '✓ 10-Song Album Builder & Roster Management',
        '✓ Drive / Sheets & n8n Automation Center',
      ],
      status: '100% Implemented',
    },
    {
      phase: 'Priority 2: Operations & Distribution (ACTIVE)',
      items: [
        '✓ AI Artwork Studio (3000×3000px master covers)',
        '✓ DistroKid Assisted Distribution Center & DDEX',
        '✓ Friday Release Calendar & Lead Time Optimizer',
        '✓ Super Admin Formal Sign-Off Gate',
      ],
      status: '100% Implemented',
    },
    {
      phase: 'Priority 3 & 4: APIs & Revenue Intelligence (ACTIVE)',
      items: [
        '✓ YouTube Analytics API v2 Ingestion',
        '✓ Spotify for Artists Partner Data Ingestion',
        '✓ Distributor Statement CSV Parsing',
        '✓ Master vs Artist Splits & Recoupment Tracker',
      ],
      status: '100% Implemented',
    },
  ];

  return (
    <div className="space-y-6 max-w-6xl mx-auto animate-in fade-in">
      {/* Overview Card */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-cyan-950/40 via-slate-900 to-slate-950 border border-cyan-500/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <CheckCircle2 className="w-5 h-5 text-cyan-400" />
            <h2 className="text-lg font-bold text-white">MUSIC OS - Full Production Suite Roadmap</h2>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              19 / 19 Deliverables Active
            </span>
          </div>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            All foundation systems, distribution workflows, AI artwork generation, platform API ingestion, and revenue intelligence are fully deployed and wired with real Cloud Firestore database storage, authentication, and test suites.
          </p>
        </div>

        <div className="px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-center shrink-0">
          <p className="text-[10px] text-slate-400 uppercase font-mono">Priority 1 Status</p>
          <p className="text-base font-extrabold text-cyan-400">100% COMPLETE</p>
        </div>
      </div>

      {/* Deliverables Checklist */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        <div className="p-4 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Priority 1 Deliverables Checklist
          </h3>
          <span className="text-xs text-slate-400">Section 25 Compliance</span>
        </div>

        <div className="divide-y divide-slate-800/80">
          {priority1Deliverables.map((item, idx) => (
            <div key={idx} className="p-4 flex items-start gap-3 hover:bg-slate-800/20 transition">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-white">{item.title}</p>
                <p className="text-xs text-slate-400 mt-0.5">{item.desc}</p>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 shrink-0">
                ACTIVE
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Future Roadmap */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {futurePhases.map((phase, idx) => (
          <div key={idx} className="p-5 rounded-xl border border-slate-800 bg-slate-900/40 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white">{phase.phase}</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                {phase.status}
              </span>
            </div>
            <ul className="space-y-1.5 text-xs text-slate-400">
              {phase.items.map((it, i) => (
                <li key={i} className="flex items-center gap-2">
                  <ArrowRight className="w-3 h-3 text-cyan-400 shrink-0" />
                  <span>{it}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
};
