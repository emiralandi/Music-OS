import React from 'react';
import { Database, ShieldCheck, FileCode, CheckCircle, Table, Lock } from 'lucide-react';

export const DatabaseSchemaDoc: React.FC = () => {
  const collections = [
    {
      name: 'organizations',
      docId: '{organizationId}',
      description: 'Record labels, distribution imprints, and operational divisions.',
      fields: ['id: string (PK)', 'name: string', 'code: string', 'description: string', 'createdAt: string', 'createdBy: string'],
      access: 'Read: Auth users | Write: Auth users / Admin',
    },
    {
      name: 'users',
      docId: '{userId}',
      description: 'Platform members mapped to organization with RBAC role authorization.',
      fields: ['id: string (PK)', 'email: string', 'displayName: string', 'role: UserRole', 'organizationId: string', 'status: active|invited', 'createdAt: string'],
      access: 'Read: Own profile or Admin | Write: Own profile or Admin',
    },
    {
      name: 'artists',
      docId: '{artistId}',
      description: 'Music roster profiles, stage names, biographical copy, and genre tags.',
      fields: ['id: string (PK)', 'name: string', 'stageName: string', 'organizationId: string', 'primaryGenre: string', 'bio: string', 'status: string', 'channelsCount: number'],
      access: 'Read: Auth in Org | Write: Auth in Org',
    },
    {
      name: 'genres',
      docId: '{genreId}',
      description: 'Music genres linked to dedicated Google Drive directories and production BPM ranges.',
      fields: ['id: string (PK)', 'name: string', 'slug: string', 'bpmRange: string', 'defaultDriveFolder: string', 'organizationId: string'],
      access: 'Read: Auth in Org | Write: Auth in Org',
    },
    {
      name: 'channels',
      docId: '{channelId}',
      description: 'Digital channels across YouTube, Spotify, TikTok, and Instagram with subscriber tallies.',
      fields: ['id: string (PK)', 'name: string', 'platform: PlatformType', 'channelUrl: string', 'organizationId: string', 'artistIds: string[]', 'subscriberCount: number'],
      access: 'Read: Auth in Org | Write: Auth in Org',
    },
    {
      name: 'songs',
      docId: '{songId}',
      description: 'Central operational song ledger tracking status from GENERATED to PUBLISHED.',
      fields: ['id: string (PK)', 'title: string', 'artistId: string', 'genreId: string', 'organizationId: string', 'durationSeconds: number', 'audioUrl: string', 'driveFileId: string', 'lyrics: string', 'productionStatus: enum', 'distributionStatus: enum', 'viralPotentialScore: number'],
      access: 'Read: Auth in Org | Write: Auth in Org',
    },
    {
      name: 'albums',
      docId: '{albumId}',
      description: 'Curated 10-song releases, EPs, and singles ready for distribution queuing.',
      fields: ['id: string (PK)', 'title: string', 'organizationId: string', 'primaryArtistId: string', 'trackCount: number (default 10)', 'songIds: string[]', 'status: enum', 'coverArtworkUrl: string', 'releaseDate: string'],
      access: 'Read: Auth in Org | Write: Auth in Org',
    },
    {
      name: 'integrations',
      docId: '{integrationId}',
      description: 'External service bindings (Google Drive OAuth, Google Sheets column mappings, n8n webhook URLs).',
      fields: ['id: string (PK)', 'organizationId: string', 'type: enum', 'name: string', 'status: connected|not_connected|demo_mode', 'configPayload: object', 'lastSyncAt: string'],
      access: 'Read: Auth in Org | Write: Admin/Auth in Org',
    },
    {
      name: 'automationJobs',
      docId: '{jobId}',
      description: 'Idempotent webhook trigger logs and execution callbacks from n8n.',
      fields: ['id: string (PK)', 'organizationId: string', 'eventType: string', 'workflowName: string', 'webhookUrl: string', 'status: COMPLETED|RUNNING|FAILED', 'payload: object', 'responseLog: string', 'timestamp: string'],
      access: 'Read: Auth in Org | Write: Auth in Org',
    },
    {
      name: 'auditLogs',
      docId: '{logId}',
      description: 'Immutable security log recording approvals, mutations, and workflow triggers.',
      fields: ['id: string (PK)', 'organizationId: string', 'userId: string', 'userEmail: string', 'action: string', 'entityType: string', 'entityId: string', 'details: string', 'timestamp: string'],
      access: 'Read: Auth in Org | Write: Append-only (no update/delete)',
    },
  ];

  return (
    <div className="space-y-6 max-w-6xl mx-auto animate-in fade-in">
      {/* Header Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <Database className="w-5 h-5 text-cyan-400" />
            <h2 className="text-lg font-bold text-white">Cloud Firestore Schema Architecture</h2>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              Zero-Trust Hardened
            </span>
          </div>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            Normalized document schemas designed for multi-tenant isolation with <code className="text-cyan-400">organizationId</code> scoping, immutable audit logging, and attribute-based security rules.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-right">
            <p className="text-[10px] text-slate-400 uppercase font-mono">Collections</p>
            <p className="text-sm font-bold text-cyan-400">{collections.length} Defined</p>
          </div>
          <div className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-right">
            <p className="text-[10px] text-slate-400 uppercase font-mono">Security Rules</p>
            <p className="text-sm font-bold text-emerald-400">Deployed</p>
          </div>
        </div>
      </div>

      {/* Collections Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {collections.map((col) => (
          <div
            key={col.name}
            className="p-5 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Table className="w-4 h-4 text-cyan-400" />
                <span className="font-mono text-sm font-bold text-white">{col.name}</span>
              </div>
              <span className="font-mono text-[10px] text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                {col.docId}
              </span>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">{col.description}</p>

            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                Schema Fields
              </p>
              <div className="flex flex-wrap gap-1.5">
                {col.fields.map((field, idx) => (
                  <span
                    key={idx}
                    className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-950 text-slate-300 border border-slate-800"
                  >
                    {field}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
              <div className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-purple-400" />
                <span>{col.access}</span>
              </div>
              <span className="text-emerald-400 text-[10px] font-semibold">Active</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
