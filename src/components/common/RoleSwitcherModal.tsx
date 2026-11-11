import React from 'react';
import { X, Shield, Check, Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types';

interface RoleSwitcherModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RoleSwitcherModal: React.FC<RoleSwitcherModalProps> = ({ isOpen, onClose }) => {
  const { userProfile, switchProfileRole } = useAuth();

  if (!isOpen) return null;

  const rolesConfig: { role: UserRole; title: string; desc: string; permissions: string[] }[] = [
    {
      role: 'super_admin',
      title: 'Super Admin',
      desc: 'Full system control: Organization setup, Google Drive & n8n configs, DistroKid approvals, and team management.',
      permissions: ['Manage Organizations', 'Approve Songs & Albums', 'Trigger Automations', 'Manage Distribution', 'View Financial Analytics'],
    },
    {
      role: 'label_admin',
      title: 'Label Admin',
      desc: 'Organization-level administrative rights. Can manage roster, songs, and trigger pipeline events.',
      permissions: ['Manage Roster & Genres', 'Approve Songs', 'Trigger Automations', 'View Analytics'],
    },
    {
      role: 'music_manager',
      title: 'Music Manager',
      desc: 'Oversees song generation, listens to audio previews, edits lyrics and metadata, and approves tracks.',
      permissions: ['Approve / Reject Songs', 'Assign Songs to Albums', 'Trigger Generation Workflows'],
    },
    {
      role: 'distribution_manager',
      title: 'Distribution Manager',
      desc: 'Prepares distribution batches, validates metadata checklists, and schedules release dates.',
      permissions: ['Manage Album Builder', 'Review Metadata Checklists', 'Queue DistroKid Submissions'],
    },
    {
      role: 'analyst',
      title: 'Analyst',
      desc: 'Read-only access to streaming metrics, YouTube analytics, and AI viral prediction scores.',
      permissions: ['View Performance Dashboards', 'Inspect AI Viral Radar', 'Export Metric Reports'],
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center">
              <Shield className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Role-Based Access Control (RBAC) Switcher</h2>
              <p className="text-xs text-slate-400">
                Switch active persona to test system permissions and UI enforcement
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Roles List */}
        <div className="p-6 overflow-y-auto space-y-3 flex-1 scrollbar-thin scrollbar-thumb-slate-800">
          {rolesConfig.map((item) => {
            const isSelected = userProfile.role === item.role;
            return (
              <div
                key={item.role}
                onClick={() => {
                  switchProfileRole(item.role);
                  onClose();
                }}
                className={`p-4 rounded-xl border cursor-pointer transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                  isSelected
                    ? 'bg-purple-950/20 border-purple-500/50 shadow-md shadow-purple-900/10'
                    : 'bg-slate-950/40 border-slate-800/80 hover:bg-slate-800/50 hover:border-slate-700'
                }`}
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-white">{item.title}</span>
                    {isSelected && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40">
                        Active Persona
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400">{item.desc}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {item.permissions.map((p, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700/60"
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition ${
                    isSelected
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {isSelected ? 'Selected' : 'Switch'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
