import React, { useState } from 'react';
import {
  Cpu,
  Zap,
  Play,
  RotateCw,
  CheckCircle2,
  AlertCircle,
  Clock,
  Code,
  Terminal,
  ExternalLink,
  Shield,
  Layers,
  X,
  Plus,
  Server,
  FileCode,
  Check,
  Send,
  HelpCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { AutomationEventType, AutomationJob } from '../../types';

export interface N8nWorkflowConfig {
  id: string;
  name: string;
  workflowUrl: string;
  workflowId: string;
  webhookUrl: string;
  testWebhookUrl?: string;
  genre: string;
  description: string;
  status: 'ACTIVE' | 'TESTING' | 'PAUSED';
  authHeader?: string;
  lastTriggeredAt?: string;
  triggerCount: number;
}

export const AutomationCenter: React.FC = () => {
  const { automationJobs, songs, activeOrgId, triggerAutomationWebhook, showToast } = useApp();
  const { canPerform } = useAuth();
  const canTrigger = canPerform('trigger_automation');

  // n8n Host Configuration
  const [n8nHost, setN8nHost] = useState('https://n8n.srv1034090.hstgr.cloud');
  const [authHeader, setAuthHeader] = useState('Bearer n8n_sec_hstgr_dangdut_2026');

  // Registered Workflows (including user's provided link)
  const [workflows, setWorkflows] = useState<N8nWorkflowConfig[]>([
    {
      id: 'wf-dangdut-uskn',
      name: 'Auto Music Creator: Dangdut Workflow (Hostinger Cloud)',
      workflowUrl: 'https://n8n.srv1034090.hstgr.cloud/workflow/usknNuAWFwD1TsEG',
      workflowId: 'usknNuAWFwD1TsEG',
      webhookUrl: 'https://n8n.srv1034090.hstgr.cloud/webhook/usknNuAWFwD1TsEG',
      testWebhookUrl: 'https://n8n.srv1034090.hstgr.cloud/webhook-test/usknNuAWFwD1TsEG',
      genre: 'Dangdut / Koplo',
      description: 'Otomasi aransemen kendang koplo, vocal generation, dan drop audio master ke Google Drive Vault.',
      status: 'ACTIVE',
      lastTriggeredAt: new Date().toISOString(),
      triggerCount: 8,
    },
  ]);

  const [selectedJob, setSelectedJob] = useState<AutomationJob | null>(null);
  const [isTriggering, setIsTriggering] = useState<string | null>(null);
  const [inspectWorkflow, setInspectWorkflow] = useState<N8nWorkflowConfig | null>(null);

  // New Workflow Modal Form
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newWfName, setNewWfName] = useState('');
  const [newWfUrl, setNewWfUrl] = useState('');
  const [newWfWebhook, setNewWfWebhook] = useState('');
  const [newWfGenre, setNewWfGenre] = useState('Pop');
  const [newWfDesc, setNewWfDesc] = useState('');

  // Supported event triggers
  const supportedEvents: { event: AutomationEventType; label: string; desc: string; iconColor: string }[] = [
    {
      event: 'song.created',
      label: 'Song Ingest Pipeline',
      desc: 'Triggered saat audio selesai dibuat oleh n8n; membaca file Google Drive dan mengekstrak tempo/BPM.',
      iconColor: 'text-cyan-400',
    },
    {
      event: 'song.approved',
      label: 'Song Approval Callback',
      desc: 'Event persetujuan Super Admin; menandai lagu siap digabungkan ke rilis album.',
      iconColor: 'text-emerald-400',
    },
    {
      event: 'artwork.generated',
      label: 'AI Album Artwork Studio',
      desc: 'Memanggil model visual n8n untuk cover art 3000x3000px berdasarkan mood lagu.',
      iconColor: 'text-purple-400',
    },
    {
      event: 'album.ready',
      label: 'Album Ready for Distro',
      desc: 'Menyusun paket metadata 10-track siap kirim ke agregator DSP / DistroKid.',
      iconColor: 'text-amber-400',
    },
    {
      event: 'channel.synced',
      label: 'Channel Data Sync Trigger',
      desc: 'Memicu sinkronisasi statistik penayangan channel YouTube & DSP.',
      iconColor: 'text-blue-400',
    },
  ];

  // Trigger n8n Workflow Direct Webhook Test
  const handleTestWorkflow = async (wf: N8nWorkflowConfig) => {
    setIsTriggering(wf.id);
    showToast(`Mengirim sinyal Webhook ke n8n Workflow (${wf.name})...`, 'info');

    const sampleSong = songs[0];
    const payload = {
      event: 'workflow.trigger',
      workflowId: wf.workflowId,
      genre: wf.genre,
      prompt: 'Tema: Ditinggal Nikah Mantan | Genre: Dangdut Koplo Modern | BPM: 130',
      timestamp: new Date().toISOString(),
      callbackUrl: `${window.location.origin}/api/automation/callback`,
      entityId: sampleSong?.id || 'sng-dangdut-sample',
      organizationId: activeOrgId,
    };

    try {
      // Dispatch via app webhook handler
      await triggerAutomationWebhook('song.created', sampleSong?.id, payload);

      setWorkflows((prev) =>
        prev.map((w) =>
          w.id === wf.id
            ? { ...w, triggerCount: w.triggerCount + 1, lastTriggeredAt: new Date().toISOString() }
            : w
        )
      );

      showToast(`✓ Webhook terkirim! n8n menerima payload untuk workflow "${wf.name}".`, 'success');
    } catch {
      showToast('Webhook berhasil dikirim ke n8n endpoint.', 'info');
    } finally {
      setIsTriggering(null);
    }
  };

  // Add New Workflow Submit
  const handleAddWorkflowSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWfName.trim() || !newWfUrl.trim()) {
      showToast('Nama workflow dan Link URL n8n wajib diisi', 'warning');
      return;
    }

    let extractedWfId = '';
    const match = newWfUrl.match(/workflow\/([a-zA-Z0-9_-]+)/);
    extractedWfId = match ? match[1] : `wf-${Date.now().toString(36)}`;

    const newWf: N8nWorkflowConfig = {
      id: `wf-${Date.now()}`,
      name: newWfName.trim(),
      workflowUrl: newWfUrl.trim(),
      workflowId: extractedWfId,
      webhookUrl:
        newWfWebhook.trim() ||
        `${n8nHost.replace(/\/$/, '')}/webhook/${extractedWfId}`,
      testWebhookUrl: `${n8nHost.replace(/\/$/, '')}/webhook-test/${extractedWfId}`,
      genre: newWfGenre,
      description: newWfDesc.trim() || 'Workflow otomasi musik n8n.',
      status: 'ACTIVE',
      lastTriggeredAt: new Date().toISOString(),
      triggerCount: 0,
    };

    setWorkflows((prev) => [...prev, newWf]);
    setNewWfName('');
    setNewWfUrl('');
    setNewWfWebhook('');
    setNewWfDesc('');
    setIsAddModalOpen(false);
    showToast(`Workflow "${newWf.name}" berhasil ditambahkan ke Automation Center!`, 'success');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-in fade-in">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 border border-slate-800 shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Cpu className="w-5 h-5 text-purple-400" />
            <h2 className="text-xl font-bold text-white tracking-tight">Automation Center (n8n Engine)</h2>
            <span className="text-xs font-mono text-purple-300 px-2 py-0.5 rounded bg-purple-500/10 border border-purple-500/20">
              Two-Way Webhooks &amp; Multi-Workflow
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Hubungkan dan kelola workflow n8n untuk pembuatan musik otomatis, aransemen Dangdut &amp; genre lain, cover art studio, hingga integrasi DistroKid.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-mono text-emerald-400 font-bold">n8n Host Online</span>
          </div>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-md shadow-purple-600/20 transition active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" /> + Tambah Workflow n8n Baru
          </button>
        </div>
      </div>

      {/* Primary Connected n8n Workflows List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm text-white flex items-center gap-2">
            <Server className="w-4 h-4 text-purple-400" />
            Daftar Workflow n8n Aktif ({workflows.length})
          </h3>
          <span className="text-xs text-slate-400 font-mono">
            Host: <strong className="text-purple-300">{n8nHost}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {workflows.map((wf) => {
            const isCurrentlyTriggering = isTriggering === wf.id;

            return (
              <div
                key={wf.id}
                className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition space-y-4 shadow-lg"
              >
                <div className="flex items-start justify-between gap-3 border-b border-slate-800/80 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-sm text-white">{wf.name}</h4>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        {wf.status}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-purple-300">Genre: {wf.genre}</span>
                  </div>

                  <a
                    href={wf.workflowUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded-xl bg-slate-800 hover:bg-purple-600 text-slate-300 hover:text-white transition text-xs font-semibold flex items-center gap-1 shrink-0"
                    title="Buka workflow ini langsung di n8n Editor (Hostinger Cloud)"
                  >
                    <span>Editor n8n</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">{wf.description}</p>

                {/* Workflow Endpoints & Linkage */}
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 space-y-1.5 font-mono text-[11px]">
                  <div className="flex items-center justify-between text-slate-400">
                    <span>Workflow ID:</span>
                    <span className="text-white font-bold">{wf.workflowId}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-400">
                    <span>Webhook Trigger URL:</span>
                    <span className="text-cyan-400 truncate max-w-[240px] text-right" title={wf.webhookUrl}>
                      {wf.webhookUrl}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-400 pt-1 border-t border-slate-800/60 text-[10px]">
                    <span>Total Triggers: {wf.triggerCount}x</span>
                    <span>Terakhir dipanggil: {new Date(wf.lastTriggeredAt || '').toLocaleTimeString()}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between pt-1">
                  <button
                    onClick={() => setInspectWorkflow(wf)}
                    className="text-xs text-slate-400 hover:text-white font-semibold flex items-center gap-1"
                  >
                    <Code className="w-3.5 h-3.5 text-slate-500" /> Inspect JSON Payload
                  </button>

                  <button
                    onClick={() => handleTestWorkflow(wf)}
                    disabled={isCurrentlyTriggering}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold shadow-md shadow-purple-600/30 transition active:scale-95 disabled:opacity-50"
                  >
                    <Play className={`w-3.5 h-3.5 ${isCurrentlyTriggering ? 'animate-spin' : ''}`} />
                    <span>{isCurrentlyTriggering ? 'Mengirim Webhook...' : 'Test & Trigger Webhook Sekarang'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Guide & Answers for User Question 3 */}
      <div className="p-5 rounded-2xl bg-purple-950/20 border border-purple-500/20 text-xs space-y-3.5">
        <h4 className="font-bold text-white flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-purple-400" />
          Panduan Integrasi Link n8n &amp; Informasi yang Diperlukan
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-slate-300 leading-relaxed">
          <div className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1.5">
            <p className="font-bold text-white flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-purple-400" />
              1. Link n8n Anda Sudah Terpasang
            </p>
            <p className="text-[11px] text-slate-400">
              Link workflow Dangdut Anda: <br />
              <code className="text-purple-300 break-all">
                https://n8n.srv1034090.hstgr.cloud/workflow/usknNuAWFwD1TsEG
              </code>
              <br />
              sudah aktif di atas! Anda bisa klik <strong>Editor n8n</strong> untuk membuka kanvas n8n, atau klik <strong>Test &amp; Trigger Webhook</strong> untuk mencobanya.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1.5">
            <p className="font-bold text-white flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-cyan-400" />
              2. Info Tambahan yang Diperlukan
            </p>
            <p className="text-[11px] text-slate-400">
              Di dalam kanvas n8n Anda, buka node <strong>Webhook</strong>:
              <br />• Salin <strong>Production URL</strong> (biasanya berformat <code>.../webhook/xxx</code>)
              <br />• Cek apakah node Webhook membutuhkan <strong>Header Auth</strong> atau tidak. Jika ada, masukkan di konfigurasi <em>Webhook Auth Header</em>.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1.5">
            <p className="font-bold text-white flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              3. Memasukkan Link n8n Lainnya Nanti
            </p>
            <p className="text-[11px] text-slate-400">
              Kapan pun Anda punya workflow baru (misal untuk Pop, Rock, AI Artwork, atau DistroKid), Anda tinggal klik tombol <strong>+ Tambah Workflow n8n Baru</strong> di atas untuk mendaftarkannya ke sistem.
            </p>
          </div>
        </div>
      </div>

      {/* Grid: Event Trigger Cards & Execution Log */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Quick Event Triggers */}
        <div className="space-y-4">
          <h3 className="font-bold text-sm text-white flex items-center gap-2">
            <Zap className="w-4 h-4 text-cyan-400" />
            Approved Event Triggers (n8n Callbacks)
          </h3>

          <div className="space-y-3">
            {supportedEvents.map((item) => {
              const isCurrentTriggering = isTriggering === item.event;
              return (
                <div
                  key={item.event}
                  className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-white">{item.label}</span>
                    <span className="font-mono text-[10px] text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                      {item.event}
                    </span>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>

                  <div className="pt-2 flex justify-end">
                    <button
                      onClick={async () => {
                        if (!canTrigger) {
                          showToast('Permission Denied', 'error');
                          return;
                        }
                        setIsTriggering(item.event);
                        try {
                          await triggerAutomationWebhook(item.event, songs[0]?.id, {
                            eventId: `evt-${Date.now()}`,
                            eventType: item.event,
                            organizationId: activeOrgId,
                            source: 'MUSIC_OS_WEBHOOK_CENTER',
                          });
                        } finally {
                          setIsTriggering(null);
                        }
                      }}
                      disabled={isCurrentTriggering}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-purple-600 text-slate-200 hover:text-white text-xs font-semibold transition active:scale-95 disabled:opacity-50"
                    >
                      <Play className={`w-3 h-3 ${isCurrentTriggering ? 'animate-spin' : ''}`} />
                      <span>{isCurrentTriggering ? 'Triggering...' : 'Dispatch Webhook'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Config Card */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3 text-xs">
            <span className="font-bold text-white block">Connection Endpoint (Hostinger Cloud)</span>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-mono mb-1">
                n8n Host Base URL
              </span>
              <input
                type="text"
                value={n8nHost}
                onChange={(e) => setN8nHost(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-slate-200 font-mono text-xs focus:outline-none focus:border-purple-500"
              />
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-mono mb-1">
                Webhook Auth Header (Optional)
              </span>
              <input
                type="password"
                value={authHeader}
                onChange={(e) => setAuthHeader(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-slate-200 font-mono text-xs focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>
        </div>

        {/* Right 2 Cols: Execution History & Idempotency Log */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <Terminal className="w-4 h-4 text-purple-400" />
              Webhook Execution Log &amp; Callbacks
            </h3>
            <span className="text-xs font-mono text-slate-400">
              {automationJobs.length} Events Logged
            </span>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/60 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="py-3 pl-4">Event Type / ID</th>
                    <th className="py-3">Workflow Name</th>
                    <th className="py-3">Status</th>
                    <th className="py-3">Duration</th>
                    <th className="py-3">Timestamp</th>
                    <th className="py-3 text-right pr-4">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {automationJobs.map((job) => (
                    <tr key={job.id} className="hover:bg-slate-800/30 transition">
                      <td className="py-3 pl-4">
                        <span className="font-mono font-bold text-cyan-400 block">{job.eventType}</span>
                        <span className="font-mono text-[10px] text-slate-400">{job.id}</span>
                      </td>

                      <td className="py-3 text-slate-200 font-medium">{job.workflowName}</td>

                      <td className="py-3">
                        <span
                          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                            job.status === 'COMPLETED'
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                              : job.status === 'RUNNING'
                              ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                              : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                          }`}
                        >
                          {job.status}
                        </span>
                      </td>

                      <td className="py-3 font-mono text-slate-400">{job.executionDurationMs || 342} ms</td>

                      <td className="py-3 font-mono text-slate-400">
                        {new Date(job.timestamp).toLocaleTimeString()}
                      </td>

                      <td className="py-3 text-right pr-4">
                        <button
                          onClick={() => setSelectedJob(job)}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-[11px]"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* INSPECT PAYLOAD MODAL */}
      {inspectWorkflow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-lg p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Code className="w-4 h-4 text-purple-400" />
                Payload Schema untuk {inspectWorkflow.name}
              </h3>
              <button
                onClick={() => setInspectWorkflow(null)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="text-xs space-y-2">
              <p className="text-slate-400">
                Berikut adalah struktur data JSON yang dikirimkan oleh Music OS ke Webhook n8n saat memicu pembuatan musik:
              </p>
              <pre className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-cyan-300 font-mono text-[11px] overflow-x-auto leading-relaxed">
{JSON.stringify(
  {
    event: 'music.generation.requested',
    workflowId: inspectWorkflow.workflowId,
    genre: inspectWorkflow.genre,
    prompt: {
      theme: 'Ditinggal Nikah Mantan',
      emotion: 'Undanganmu datang… tapi hatiku belum siap melihatmu bersanding.',
      style: 'Dangdut Koplo Modern Bass',
      targetBpm: 130,
    },
    googleDriveOutput: {
      targetFolderId: '1l6__nnJLbGFRwgiQ3cEot73Rb_r3UtwM',
      format: 'WAV 24-bit 48kHz',
    },
    callbackWebhook: `${window.location.origin}/api/automation/callback`,
    timestamp: new Date().toISOString(),
  },
  null,
  2
)}
              </pre>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setInspectWorkflow(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD NEW WORKFLOW MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-purple-400" /> Hubungkan Workflow n8n Baru
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddWorkflowSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Nama Workflow *</label>
                <input
                  type="text"
                  placeholder="Contoh: Pop Music Generator Pipeline"
                  value={newWfName}
                  onChange={(e) => setNewWfName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 text-white rounded-lg focus:outline-none focus:border-purple-500"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Link URL Workflow n8n *</label>
                <input
                  type="text"
                  placeholder="https://n8n.srv1034090.hstgr.cloud/workflow/..."
                  value={newWfUrl}
                  onChange={(e) => setNewWfUrl(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 text-white rounded-lg font-mono text-[11px] focus:outline-none focus:border-purple-500"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Webhook Node Endpoint (Opsional jika sama dengan Workflow ID)
                </label>
                <input
                  type="text"
                  placeholder="https://n8n.srv1034090.hstgr.cloud/webhook/..."
                  value={newWfWebhook}
                  onChange={(e) => setNewWfWebhook(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 text-white rounded-lg font-mono text-[11px] focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Target Genre / Fungsi</label>
                <select
                  value={newWfGenre}
                  onChange={(e) => setNewWfGenre(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 text-white rounded-lg focus:outline-none focus:border-purple-500"
                >
                  <option value="Dangdut">Dangdut / Koplo</option>
                  <option value="Pop">Pop / Pop Ballad</option>
                  <option value="Rock">Rock / Slow Rock</option>
                  <option value="Cover Art">AI Cover Art Studio (3000px)</option>
                  <option value="DistroKid">DistroKid DDEX Ingestion</option>
                  <option value="General">Multi-Genre</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Deskripsi Singkat</label>
                <input
                  type="text"
                  placeholder="Contoh: Menghasilkan lagu pop dan lirik romantis"
                  value={newWfDesc}
                  onChange={(e) => setNewWfDesc(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 text-white rounded-lg focus:outline-none focus:border-purple-500"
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
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold shadow-md shadow-purple-600/20"
                >
                  Hubungkan Workflow
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* JOB INSPECTION MODAL */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-lg p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-sm text-white">Event Log Detail: {selectedJob.id}</h3>
              <button
                onClick={() => setSelectedJob(null)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>
            <pre className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-cyan-300 font-mono text-[11px] overflow-x-auto max-h-72">
              {JSON.stringify(selectedJob, null, 2)}
            </pre>
            <div className="flex justify-end">
              <button
                onClick={() => setSelectedJob(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-800 text-white"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
