import React, { useState, useEffect } from 'react';
import { KeyRound, Shield, Lock, Stethoscope, UserCog } from 'lucide-react';
import { authService } from '../../services/authService';
import { Role, User } from '../../types';

const ALL_ROLES: Role[] = ['STUDENT', 'MEDICAL_STAFF', 'ADMIN', 'RESEARCHER', 'EMERGENCY_RESPONDER'];

export const RoleManagement: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const currentUser = authService.getCurrentUser();

  const loadUsers = () => {
    authService.getUsers().then(setUsers);
  };

  useEffect(() => {
    loadUsers();
    const unsub = authService.subscribe(loadUsers);
    return () => unsub();
  }, []);

  const handleRoleChange = async (u: User, nextRole: Role) => {
    if (u.role === nextRole) return;
    setStatusMessage(null);
    try {
      await authService.adminUpdateUserRole(u.id, nextRole);
      setStatusMessage(`Updated ${u.name}'s role to ${nextRole}.`);
    } catch (err: unknown) {
      setStatusMessage(err instanceof Error ? err.message : 'Failed to update role.');
    }
  };

  const handleStatusToggle = async (u: User) => {
    setStatusMessage(null);
    try {
      const nextActive = !(u.active !== false);
      await authService.adminUpdateUserStatus(u.id, nextActive);
      setStatusMessage(`${u.name} account ${nextActive ? 'activated' : 'suspended'}.`);
    } catch (err: unknown) {
      setStatusMessage(err instanceof Error ? err.message : 'Failed to update status.');
    }
  };
  return (
    <div className="space-y-6 theme-admin animate-fade-in pb-12 text-slate-800 dark:text-slate-100">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <KeyRound className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">RBAC Role & Granular Permission Matrix</h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Enforce least-privilege security controls across Student, Medical Centre, Admin, and Emergency roles.
          </p>
        </div>
      </div>

      {/* Permission Matrix Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
        
        {/* Student Permissions */}
        <div className="card-enterprise p-6 space-y-4">
          <div className="flex items-center gap-2 font-bold text-blue-600 dark:text-blue-400 text-sm">
            <Shield className="w-5 h-5" /> Student Role Controls
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <span className="font-semibold text-slate-800 dark:text-slate-200">View Own Medical & Prescription History</span>
              <span className="text-blue-600 dark:text-blue-400 font-bold">ALLOWED</span>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Modify Doctor-Entered Records</span>
              <span className="text-rose-600 dark:text-rose-400 font-bold">STRICTLY BLOCKED</span>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <span className="font-semibold text-slate-800 dark:text-slate-200">Submit Daily Health Check Symptoms</span>
              <span className="text-blue-600 dark:text-blue-400 font-bold">ALLOWED</span>
            </div>
          </div>
        </div>

        {/* Medical Staff Permissions */}
        <div className="card-enterprise p-6 space-y-4">
          <div className="flex items-center gap-2 font-bold text-sky-600 dark:text-sky-400 text-sm">
            <Stethoscope className="w-5 h-5" /> Medical Centre Clinician Controls
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <span className="font-semibold text-slate-800 dark:text-slate-200">Issue & Version Prescriptions</span>
              <span className="text-blue-600 dark:text-blue-400 font-bold">ALLOWED</span>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <span className="font-semibold text-slate-800 dark:text-slate-200">Approve AI Nutrition Recommendations</span>
              <span className="text-blue-600 dark:text-blue-400 font-bold">ALLOWED</span>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <span className="font-semibold text-slate-800 dark:text-slate-200">Search Student Directory & Record Vitals</span>
              <span className="text-blue-600 dark:text-blue-400 font-bold">ALLOWED</span>
            </div>
          </div>
        </div>

        {/* Admin Permissions */}
        <div className="card-enterprise p-6 space-y-4">
          <div className="flex items-center gap-2 font-bold text-indigo-600 dark:text-indigo-400 text-sm">
            <Lock className="w-5 h-5" /> Admin Role Controls
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <span className="font-semibold text-slate-800 dark:text-slate-200">View Aggregated Non-Clinical Metrics</span>
              <span className="text-blue-600 dark:text-blue-400 font-bold">ALLOWED</span>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <span className="text-slate-500 dark:text-slate-400 font-medium">View Detailed Individual Medical Notes</span>
              <span className="text-amber-600 dark:text-amber-400 font-bold">RESTRICTED (RBAC)</span>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <span className="font-semibold text-slate-800 dark:text-slate-200">Inspect Security & Audit Logs</span>
              <span className="text-blue-600 dark:text-blue-400 font-bold">ALLOWED</span>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <span className="text-slate-500 dark:text-slate-400 font-medium">New Consultations & Prescriptions</span>
              <span className="text-rose-600 dark:text-rose-400 font-bold">DOCTORS ONLY (RESTRICTED)</span>
            </div>
          </div>
        </div>

        {/* Emergency Responder Permissions */}
        <div className="card-enterprise p-6 space-y-4">
          <div className="flex items-center gap-2 font-bold text-rose-600 dark:text-rose-400 text-sm">
            <Shield className="w-5 h-5" /> Emergency Responder QR Access Controls
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <span className="font-semibold text-slate-800 dark:text-slate-200">View Critical Triage Info (Blood Group, Allergies)</span>
              <span className="text-blue-600 dark:text-blue-400 font-bold">ALLOWED</span>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <span className="text-slate-500 dark:text-slate-400 font-medium">View Full Consultation History</span>
              <span className="text-rose-600 dark:text-rose-400 font-bold">MASKED</span>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <span className="font-semibold text-slate-800 dark:text-slate-200">Audit Log Mandatory Emission</span>
              <span className="text-blue-600 dark:text-blue-400 font-bold">ENFORCED</span>
            </div>
          </div>
        </div>

      </div>

      {/* Live User Role & Status Controls */}
      <div className="card-enterprise p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-sm">
            <UserCog className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            Live Account Role &amp; Access Controls
          </div>
          {statusMessage && (
            <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">{statusMessage}</span>
          )}
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
          <table className="w-full text-left">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 uppercase text-[10px]">
              <tr>
                <th className="p-3">User</th>
                <th className="p-3">Email</th>
                <th className="p-3">Assigned Role</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {users.map(u => {
                const isSelf = u.id === currentUser.id;
                const isActive = u.active !== false;
                return (
                  <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="p-3 font-bold text-slate-900 dark:text-white">{u.name}</td>
                    <td className="p-3 text-slate-600 dark:text-slate-300">{u.email}</td>
                    <td className="p-3">
                      <select
                        aria-label={`Role for ${u.name}`}
                        disabled={isSelf}
                        value={u.role}
                        onChange={e => handleRoleChange(u, e.target.value as Role)}
                        className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white disabled:opacity-50"
                      >
                        {ALL_ROLES.map(r => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                      </select>
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${
                        isActive
                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                          : 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                      }`}>
                        {isActive ? 'ACTIVE' : 'SUSPENDED'}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() => handleStatusToggle(u)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 font-bold text-[11px] cursor-pointer disabled:opacity-40"
                      >
                        {isActive ? 'Suspend' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
