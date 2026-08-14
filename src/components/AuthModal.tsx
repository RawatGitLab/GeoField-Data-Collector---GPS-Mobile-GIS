import React, { useState } from 'react';
import { UserProfile } from '../types/gis';
import { User, Shield, Check, X, LogIn } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile;
  onUpdateUser: (user: UserProfile) => void;
}

const PRESET_USERS: UserProfile[] = [
  {
    id: 'usr_admin',
    name: 'Varun Rawat',
    email: 'varun.gis@geofield.org',
    role: 'admin',
  },
  {
    id: 'usr_surveyor_1',
    name: 'Surveyor',
    email: 'Surveyor.field@geofield.org',
    role: 'surveyor',
  },
  {
    id: 'usr_viewer_1',
    name: 'Observer',
    email: 'observer@gov.org',
    role: 'viewer',
  },
];

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onUpdateUser,
}) => {
  const [customName, setCustomName] = useState<string>(currentUser.name);
  const [customRole, setCustomRole] = useState<'admin' | 'surveyor' | 'viewer'>(currentUser.role);

  if (!isOpen) return null;

  const handleApplyCustom = () => {
    if (!customName.trim()) return;
    onUpdateUser({
      ...currentUser,
      name: customName.trim(),
      role: customRole,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/80 backdrop-blur-sm select-none animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-indigo-400" />
            <h2 className="text-base font-bold text-white">Surveyor Profile & Roles</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Preset Profiles */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-400">Select Field Account</div>
          {PRESET_USERS.map((u) => {
            const isCurrent = currentUser.email === u.email;
            return (
              <div
                key={u.id}
                onClick={() => {
                  onUpdateUser(u);
                  onClose();
                }}
                className={`p-3 rounded-2xl border cursor-pointer flex items-center justify-between transition-all ${
                  isCurrent
                    ? 'bg-indigo-600/20 border-indigo-500 text-white'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 text-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-bold text-sm">
                    {u.name.charAt(0)}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">{u.name}</div>
                    <div className="text-[10px] text-slate-400 capitalize">{u.role} • {u.email}</div>
                  </div>
                </div>
                {isCurrent && <Check className="w-4 h-4 text-indigo-400" />}
              </div>
            );
          })}
        </div>

        {/* Custom Surveyor Name Input */}
        <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2.5 pt-3">
          <div className="text-xs font-semibold text-slate-300">Or Set Custom Surveyor Name</div>
          <input
            type="text"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="Your Name"
            className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-xs"
          />
          <div className="grid grid-cols-3 gap-1.5 text-xs">
            {(['admin', 'surveyor', 'viewer'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setCustomRole(r)}
                className={`py-1.5 rounded-lg capitalize font-medium ${
                  customRole === r
                    ? 'bg-indigo-600 text-white font-bold'
                    : 'bg-slate-900 border border-slate-800 text-slate-400'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleApplyCustom}
            className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs"
          >
            Apply Profile
          </button>
        </div>
      </div>
    </div>
  );
};
