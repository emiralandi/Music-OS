import React, { useState, useMemo } from 'react';
import {
  Send,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Disc3,
  Calendar,
  ShieldCheck,
  FileText,
  Copy,
  ExternalLink,
  ChevronRight,
  Sparkles,
  Download,
  AlertCircle,
  FileCode,
  Check,
  Building2,
  Lock,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { validateAlbumDistribution, DistributionValidationSummary } from '../../utils/distributionValidator';
import { Album, DistributionWorkflowStatus } from '../../types';

interface DistributionCenterProps {
  onNavigateToArtwork?: () => void;
}

const PIPELINE_STAGES: { id: DistributionWorkflowStatus; label: string; desc: string }[] = [
  { id: 'DRAFT', label: 'Draft', desc: 'Metadata & track sequence assembly' },
  { id: 'VALIDATION', label: 'Validation', desc: '3000px artwork & checklist audit' },
  { id: 'READY_FOR_APPROVAL', label: 'Review', desc: 'Management sign-off pending' },
  { id: 'APPROVED', label: 'Approved', desc: 'Super Admin formal authorization' },
  { id: 'READY_TO_SUBMIT', label: 'Packaged', desc: 'DDEX manifest generated' },
  { id: 'SUBMITTED', label: 'Submitted', desc: 'DistroKid ingestion queued' },
  { id: 'PROCESSING', label: 'DSP Ingestion', desc: 'Spotify & Apple Music processing' },
  { id: 'LIVE', label: 'Live', desc: 'Streaming on all DSPs worldwide' },
];

export const DistributionCenter: React.FC<DistributionCenterProps> = ({ onNavigateToArtwork }) => {
  const { albums, updateAlbum, distributions, createDistribution, updateDistribution, triggerAutomationWebhook, showToast, activeOrg } = useApp();
  const { userProfile, canPerform } = useAuth();
  const canAuthorize = canPerform('manage_distribution');

  // Selected Album
  const [selectedAlbumId, setSelectedAlbumId] = useState<string>(albums[0]?.id || '');
  const currentAlbum = albums.find((a) => a.id === selectedAlbumId) || albums[0];

  // Release Date
  const [scheduledDate, setScheduledDate] = useState<string>(
    currentAlbum?.releaseDate || new Date(Date.now() + 18 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );

  // Modals & Export state
  const [isSignOffModalOpen, setIsSignOffModalOpen] = useState(false);
  const [signOffAgreement, setSignOffAgreement] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [copiedManifest, setCopiedManifest] = useState(false);

  // Audit Validation Summary
  const validationSummary: DistributionValidationSummary = useMemo(() => {
    if (!currentAlbum) {
      return {
        canSubmit: false,
        passedCount: 0,
        totalCount: 5,
        leadTimeDays: 0,
        recommendedLeadTimeDays: 14,
        items: [],
        generatedUpc: '840000000000',
      };
    }

    return validateAlbumDistribution({
      albumTitle: currentAlbum.title,
      primaryArtist: currentAlbum.primaryArtistName,
      genre: currentAlbum.genreName,
      trackCount: currentAlbum.trackCount || 10,
      hasArtwork: Boolean(currentAlbum.coverArtworkUrl),
      scheduledReleaseDate: scheduledDate,
      explicitRating: 'none',
      copyrightNotice: currentAlbum.copyrightNotice || `(P) 2026 ${activeOrg?.name || 'Aura Music Group'}`,
    });
  }, [currentAlbum, scheduledDate, activeOrg]);

  // Snap to Next Optimal Friday (Distributor Industry Standard)
  const handleSnapToFriday = () => {
    const d = new Date();
    // Add minimum 14 days
    d.setDate(d.getDate() + 14);
    // Find next Friday (day 5)
    while (d.getDay() !== 5) {
      d.setDate(d.getDate() + 1);
    }
    const isoDate = d.toISOString().split('T')[0];
    setScheduledDate(isoDate);
    showToast(`Snapped release date to optimal Friday: ${isoDate} (14+ days lead time)`, 'info');
  };

  // Stage mapping helper
  const getCurrentStageIndex = (status: DistributionWorkflowStatus): number => {
    const idx = PIPELINE_STAGES.findIndex((s) => s.id === status);
    return idx === -1 ? 0 : idx;
  };

  const currentStageIndex = getCurrentStageIndex(
    (currentAlbum?.status as DistributionWorkflowStatus) || 'DRAFT'
  );

  // Formal Super Admin Sign-Off
  const handlePerformSignOff = async () => {
    if (!canAuthorize) {
      showToast('Permission Denied: Requires Super Admin or Distribution Manager role.', 'error');
      return;
    }

    if (!signOffAgreement) {
      showToast('Please confirm and check the legal authorization declaration.', 'warning');
      return;
    }

    if (!validationSummary.canSubmit) {
      showToast('Validation checklist incomplete: Resolve errors before sign-off.', 'error');
      return;
    }

    await updateAlbum(currentAlbum.id, {
      status: 'APPROVED',
      releaseDate: scheduledDate,
      upcCode: currentAlbum.upcCode || validationSummary.generatedUpc,
    });

    setIsSignOffModalOpen(false);
    setSignOffAgreement(false);
    showToast(`Super Admin formal sign-off completed for "${currentAlbum.title}"! Ready for submission.`, 'success');
  };

  // Submit to DistroKid
  const handleSubmitToDistroKid = async () => {
    if (!canAuthorize) {
      showToast('Permission Denied: Super Admin or Distribution Manager access required.', 'error');
      return;
    }

    if (currentAlbum.status !== 'APPROVED' && currentAlbum.status !== 'DISTRIBUTION_QUEUED') {
      showToast('Album must receive formal Super Admin sign-off before submission.', 'warning');
      return;
    }

    showToast('Dispatching DistroKid DDEX metadata and media package...', 'info');

    // 1. Update album status
    await updateAlbum(currentAlbum.id, {
      status: 'SUBMITTED',
      submissionDate: new Date().toISOString(),
    });

    // 2. Create/Update distribution record
    const existingDist = distributions.find((d) => d.albumId === currentAlbum.id);
    if (existingDist) {
      await updateDistribution(existingDist.id, {
        status: 'SUBMITTED',
        submissionDate: new Date().toISOString(),
        requestedReleaseDate: scheduledDate,
      });
    } else {
      await createDistribution({
        albumId: currentAlbum.id,
        albumTitle: currentAlbum.title,
        organizationId: currentAlbum.organizationId,
        distributor: 'distrokid',
        status: 'SUBMITTED',
        submissionDate: new Date().toISOString(),
        requestedReleaseDate: scheduledDate,
        upcOrIsrn: currentAlbum.upcCode || validationSummary.generatedUpc,
        checklistNotes: 'Automated assisted upload through DistroKid Distribution Center.',
      });
    }

    // 3. Trigger automation webhook
    await triggerAutomationWebhook('distribution.approved', currentAlbum.id, {
      albumId: currentAlbum.id,
      albumTitle: currentAlbum.title,
      upc: currentAlbum.upcCode || validationSummary.generatedUpc,
      targetDistributor: 'distrokid',
      authorizedBy: userProfile.email,
      releaseDate: scheduledDate,
    });

    showToast(`Successfully submitted "${currentAlbum.title}" to DistroKid pipeline!`, 'success');
  };

  // DistroKid DDEX Manifest Payload
  const manifestData = useMemo(() => {
    return {
      distributor: 'DistroKid Inc.',
      labelName: activeOrg?.name || 'Aura Music Group',
      releaseTitle: currentAlbum?.title,
      primaryArtist: currentAlbum?.primaryArtistName,
      upc: currentAlbum?.upcCode || validationSummary.generatedUpc,
      genre: currentAlbum?.genreName,
      releaseDate: scheduledDate,
      territory: 'Worldwide',
      coverArtResolution: '3000x3000px',
      coverArtUrl: currentAlbum?.coverArtworkUrl || 'None',
      copyrightNotice: currentAlbum?.copyrightNotice || `(P) 2026 ${activeOrg?.name}`,
      tracks: Array.from({ length: currentAlbum?.trackCount || 10 }).map((_, i) => ({
        trackNumber: i + 1,
        title: `Track #${i + 1} (${currentAlbum?.genreName})`,
        isrc: `US-AMG-26-0010${(i + 1).toString().padStart(2, '0')}`,
        explicit: false,
        duration: '3:20',
      })),
    };
  }, [currentAlbum, scheduledDate, activeOrg, validationSummary]);

  const handleCopyManifest = () => {
    navigator.clipboard.writeText(JSON.stringify(manifestData, null, 2));
    setCopiedManifest(true);
    showToast('DistroKid DDEX metadata copied to clipboard!', 'info');
    setTimeout(() => setCopiedManifest(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-in fade-in">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 border border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Send className="w-5 h-5 text-cyan-400" />
            <h2 className="text-xl font-bold text-white tracking-tight">DistroKid Distribution Center</h2>
            <span className="text-xs font-mono text-cyan-300 px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/20">
              Assisted Submission Engine
            </span>
          </div>
          <p className="text-xs text-slate-400">
            End-to-end release pipeline, automated checklist verification, ISRC/UPC barcode management, and formal Super Admin sign-off.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsExportModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-200 text-xs font-semibold border border-slate-800 transition"
          >
            <FileCode className="w-3.5 h-3.5 text-cyan-400" />
            <span>Export DDEX Package</span>
          </button>
        </div>
      </div>

      {/* Visual Release Pipeline Stepper */}
      <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Release Pipeline Status
          </label>
          <span className="text-xs font-mono text-cyan-400 font-semibold">
            Stage {currentStageIndex + 1} of {PIPELINE_STAGES.length}: {PIPELINE_STAGES[currentStageIndex]?.label}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          {PIPELINE_STAGES.map((stage, idx) => {
            const isCompleted = idx < currentStageIndex;
            const isCurrent = idx === currentStageIndex;

            return (
              <div
                key={stage.id}
                className={`p-3 rounded-xl border transition text-center relative ${
                  isCurrent
                    ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-300 shadow-md shadow-cyan-500/10'
                    : isCompleted
                    ? 'bg-slate-950/80 border-emerald-500/30 text-emerald-400'
                    : 'bg-slate-950/40 border-slate-800/60 text-slate-500'
                }`}
              >
                <div className="flex items-center justify-center mb-1.5">
                  {isCompleted ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : isCurrent ? (
                    <Clock className="w-4 h-4 text-cyan-400 animate-pulse" />
                  ) : (
                    <div className="w-3.5 h-3.5 rounded-full border border-slate-700" />
                  )}
                </div>
                <p className="text-[11px] font-bold truncate">{stage.label}</p>
                <p className="text-[9px] text-slate-400 line-clamp-1 mt-0.5">{stage.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Working Grid: Left Column Release Details & Checklist, Right Column Approval & Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (7 Cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Target Release Selector Card */}
          <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                1. Select Release Package
              </label>
              <span className="text-[10px] text-slate-400 font-mono">
                {albums.length} releases in catalog
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 items-start">
              {/* Artwork Thumbnail */}
              <div className="w-24 h-24 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 shrink-0 relative group">
                {currentAlbum?.coverArtworkUrl ? (
                  <img
                    src={currentAlbum.coverArtworkUrl}
                    alt={currentAlbum.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-slate-500 p-2 text-center">
                    <Disc3 className="w-6 h-6 mb-1 text-slate-600" />
                    <span className="text-[9px] font-bold text-rose-400">No Artwork</span>
                  </div>
                )}
              </div>

              {/* Release Metadata Selector */}
              <div className="flex-1 min-w-0 space-y-2 w-full">
                <select
                  value={selectedAlbumId}
                  onChange={(e) => setSelectedAlbumId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-xl px-3 py-2.5 focus:outline-none focus:border-cyan-500 font-semibold"
                  aria-label="Select Release Package"
                >
                  {albums.map((alb) => (
                    <option key={alb.id} value={alb.id}>
                      {alb.title} — {alb.primaryArtistName} ({alb.status})
                    </option>
                  ))}
                </select>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">Primary Artist</span>
                    <strong className="text-white truncate block">{currentAlbum?.primaryArtistName}</strong>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">UPC Barcode</span>
                    <strong className="text-cyan-400 font-mono truncate block">
                      {currentAlbum?.upcCode || validationSummary.generatedUpc}
                    </strong>
                  </div>
                </div>

                {!currentAlbum?.coverArtworkUrl && onNavigateToArtwork && (
                  <button
                    onClick={onNavigateToArtwork}
                    className="flex items-center gap-1.5 text-xs text-amber-300 hover:text-amber-200 font-semibold pt-1"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                    <span>Artwork missing — Generate in AI Artwork Studio →</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Assisted Checklist Submission Table */}
          <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-cyan-400" />
                  Assisted Checklist Audit
                </h3>
                <p className="text-xs text-slate-400">
                  Automated verification against DistroKid, Apple Music & Spotify delivery guidelines.
                </p>
              </div>

              <span
                className={`text-xs font-mono font-bold px-2.5 py-1 rounded-full ${
                  validationSummary.canSubmit
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                }`}
              >
                {validationSummary.passedCount} / {validationSummary.totalCount} Passed
              </span>
            </div>

            <div className="space-y-2">
              {validationSummary.items.map((item) => (
                <div
                  key={item.id}
                  className={`p-3 rounded-xl border flex items-start justify-between gap-3 text-xs ${
                    item.passed
                      ? 'bg-slate-950/70 border-slate-800/80'
                      : 'bg-rose-950/20 border-rose-500/30'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    {item.passed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className={`font-semibold ${item.passed ? 'text-white' : 'text-rose-200'}`}>
                        {item.label}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">{item.detail}</p>
                    </div>
                  </div>

                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${
                      item.passed
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                    }`}
                  >
                    {item.passed ? 'PASSED' : item.required ? 'REQUIRED' : 'WARNING'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Schedule & Formal Sign-Off (5 Cols) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Release Calendar & Friday Optimization */}
          <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-cyan-400" />
                Release Schedule & Friday Lead Time
              </label>
              <button
                onClick={handleSnapToFriday}
                className="text-[10px] text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3" />
                Snap to Optimal Friday
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Target Release Date (00:00 EST)</label>
                <input
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-xl px-3 py-2.5 focus:outline-none focus:border-cyan-500 font-mono"
                />
              </div>

              {/* Lead Time Indicator */}
              <div
                className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
                  validationSummary.leadTimeDays >= 14
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                    : validationSummary.leadTimeDays >= 3
                    ? 'bg-amber-500/10 border-amber-500/20 text-amber-300'
                    : 'bg-rose-500/10 border-rose-500/20 text-rose-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 shrink-0" />
                  <span>
                    <strong>{validationSummary.leadTimeDays} days</strong> lead time
                  </span>
                </div>
                <span className="text-[10px] font-bold uppercase">
                  {validationSummary.leadTimeDays >= 14
                    ? 'Playlist Ready'
                    : validationSummary.leadTimeDays >= 3
                    ? 'Distro Minimum'
                    : 'Too Short'}
                </span>
              </div>
            </div>
          </div>

          {/* Submission & Sign-off Actions */}
          <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <Lock className="w-4 h-4 text-cyan-400" />
              Management Sign-Off & Submission
            </h3>

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Active Organization:</span>
                <strong className="text-white">{activeOrg?.name}</strong>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Your Role:</span>
                <strong className="text-cyan-400 uppercase font-mono">{userProfile.role.replace('_', ' ')}</strong>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Current Approval Status:</span>
                <span
                  className={`font-bold px-1.5 py-0.5 rounded text-[10px] ${
                    currentAlbum?.status === 'APPROVED' || currentAlbum?.status === 'SUBMITTED'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {currentAlbum?.status}
                </span>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              {currentAlbum?.status !== 'APPROVED' && currentAlbum?.status !== 'SUBMITTED' ? (
                <button
                  onClick={() => setIsSignOffModalOpen(true)}
                  disabled={!validationSummary.canSubmit}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-bold text-xs shadow-lg shadow-cyan-500/20 transition active:scale-98"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Super Admin Formal Sign-Off</span>
                </button>
              ) : (
                <button
                  onClick={handleSubmitToDistroKid}
                  disabled={currentAlbum?.status === 'SUBMITTED'}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 transition active:scale-98 disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {currentAlbum?.status === 'SUBMITTED'
                      ? 'Submitted to DistroKid Queue'
                      : 'Submit Release to DistroKid'}
                  </span>
                </button>
              )}

              <button
                onClick={() => setIsExportModalOpen(true)}
                className="w-full flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-300 text-xs font-semibold border border-slate-800 transition"
              >
                <FileText className="w-3.5 h-3.5 text-slate-400" />
                <span>View DDEX / JSON Package Manifest</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Formal Sign-Off Modal */}
      {isSignOffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-cyan-500/40 p-6 space-y-5 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-white">Super Admin Formal Sign-Off</h3>
                <p className="text-xs text-slate-400">Legal Authorization for Digital Music Distribution</p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
              <p className="text-slate-300">
                You are formally authorizing the release of <strong>"{currentAlbum?.title}"</strong> by{' '}
                <strong>{currentAlbum?.primaryArtistName}</strong> to commercial digital streaming platforms via DistroKid.
              </p>
              <div className="grid grid-cols-2 gap-2 text-[11px] pt-2 border-t border-slate-800 text-slate-400">
                <div>UPC: <strong className="text-white font-mono">{validationSummary.generatedUpc}</strong></div>
                <div>Release Date: <strong className="text-white font-mono">{scheduledDate}</strong></div>
              </div>
            </div>

            <label className="flex items-start gap-3 p-3 rounded-xl bg-slate-950/80 border border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={signOffAgreement}
                onChange={(e) => setSignOffAgreement(e.target.checked)}
                className="mt-0.5 rounded border-slate-700 text-cyan-500 focus:ring-cyan-500"
              />
              <span className="text-xs text-slate-300">
                I certify that all audio masters, 3000×3000px cover artwork, publishing splits, and metadata credits have been verified in accordance with label guidelines.
              </span>
            </label>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setIsSignOffModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handlePerformSignOff}
                disabled={!signOffAgreement}
                className="px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-md shadow-cyan-500/20 transition active:scale-95 disabled:opacity-40"
              >
                Authorize & Approve Release
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DDEX / JSON Export Modal */}
      {isExportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-2xl rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileCode className="w-5 h-5 text-cyan-400" />
                <h3 className="font-bold text-base text-white">DistroKid DDEX Manifest Package</h3>
              </div>
              <button
                onClick={() => setIsExportModalOpen(false)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>

            <p className="text-xs text-slate-400">
              Machine-readable release metadata package ready for direct DistroKid CSV/XML ingestion or API gateway submission.
            </p>

            <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-cyan-300 overflow-x-auto max-h-80 scrollbar-thin">
              {JSON.stringify(manifestData, null, 2)}
            </pre>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-slate-400 font-mono">Format: Standard DDEX ERN 4.2 JSON</span>
              <button
                onClick={handleCopyManifest}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-md transition active:scale-95"
              >
                {copiedManifest ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedManifest ? 'Copied to Clipboard' : 'Copy DDEX JSON'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
