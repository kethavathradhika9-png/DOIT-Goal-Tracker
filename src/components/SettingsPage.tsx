import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Download, Loader2, Shield, Trash2 } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { ThemePreference, WorkspaceData } from '../types';

interface SettingsPageProps {
  token: string;
  workspace: WorkspaceData;
  onWorkspaceUpdate: (workspace: WorkspaceData) => void;
  onAccountDeleted: () => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  token,
  workspace,
  onWorkspaceUpdate,
  onAccountDeleted,
  onNotify,
}) => {
  const [name, setName] = useState(workspace.user.name);
  const [roleTitle, setRoleTitle] = useState(workspace.user.roleTitle);
  const [dailyMinutes, setDailyMinutes] = useState(workspace.user.dailyMinutes);
  const [theme, setTheme] = useState<ThemePreference>(workspace.user.theme);
  const [notifications, setNotifications] = useState(workspace.user.notifications);
  const [privacy, setPrivacy] = useState(workspace.user.privacy);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  const handleSaveProfile = async (
    overrides?: Partial<{
      theme: ThemePreference;
      notifications: WorkspaceData['user']['notifications'];
      privacy: WorkspaceData['user']['privacy'];
    }>
  ) => {
    setSavingProfile(true);
    try {
      const res = await apiRequest<{ workspace: WorkspaceData }>('/api/user/profile', {
        method: 'PUT',
        token,
        body: {
          name: name.trim(),
          roleTitle: roleTitle.trim(),
          dailyMinutes,
          theme: overrides?.theme ?? theme,
          notifications: overrides?.notifications ?? notifications,
          privacy: overrides?.privacy ?? privacy,
        },
      });
      onWorkspaceUpdate(res.workspace);
      onNotify('success', 'Settings saved.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleThemeChange = (nextTheme: ThemePreference) => {
    setTheme(nextTheme);
    handleSaveProfile({ theme: nextTheme });
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      onNotify('error', 'New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      onNotify('error', 'New passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await apiRequest('/api/user/password', {
        method: 'PUT',
        token,
        body: { currentPassword, newPassword },
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      onNotify('success', 'Password updated successfully.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleExportData = () => {
    const blob = new Blob([JSON.stringify(workspace, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `doit-workspace-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('info', 'Workspace archive exported.');
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== 'DELETE') return;
    setDeletingAccount(true);
    try {
      await apiRequest('/api/user/account', {
        method: 'DELETE',
        token,
      });
      onNotify('info', 'Your account and workspace data have been permanently deleted.');
      onAccountDeleted();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to delete account.');
      setDeletingAccount(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827] dark:text-white">
          Settings
        </h1>
        <p className="text-sm text-[#64748B] dark:text-slate-400">
          Manage personal details, appearance, notifications, privacy, and account security.
        </p>
      </div>

      {/* 1. Personal Information & Account */}
      <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E5E7EB] dark:border-slate-800">
          <div className="flex items-center gap-3.5">
            <img
              src={workspace.user.avatarUrl}
              alt={workspace.user.name}
              referrerPolicy="no-referrer"
              className="h-12 w-12 rounded-full object-cover border border-[#E5E7EB] dark:border-slate-700"
            />
            <div>
              <h2 className="font-display text-base font-bold text-[#111827] dark:text-white">
                Personal Information & Account
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                {workspace.user.email} · Member since {workspace.user.createdAt}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleExportData}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-[#111827] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Download className="h-3.5 w-3.5" />
            Export Workspace JSON
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#111827] dark:text-slate-200 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#111827] dark:text-slate-200 mb-1.5">
              Role / Focus Title
            </label>
            <input
              type="text"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              className="w-full rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#111827] dark:text-slate-200 mb-1.5">
              Daily Focus Budget (min)
            </label>
            <input
              type="number"
              min={10}
              max={360}
              value={dailyMinutes}
              onChange={(e) => setDailyMinutes(Number(e.target.value))}
              className="w-full rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 px-3.5 py-2.5 text-sm font-mono"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            disabled={savingProfile}
            onClick={() => handleSaveProfile()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] px-5 py-2.5 text-xs font-semibold text-white transition-colors"
          >
            {savingProfile && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Save Profile
          </button>
        </div>
      </section>

      {/* 2. Theme Preferences */}
      <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-bold text-[#111827] dark:text-white">
            Theme Preferences
          </h2>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Choose how DOIT renders across your workspace.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 max-w-md">
          {(['light', 'dark', 'system'] as const).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => handleThemeChange(opt)}
              className={`rounded-xl border py-2.5 px-4 text-xs font-semibold capitalize transition-colors ${
                theme === opt
                  ? 'border-[#4F46E5] bg-[#4F46E5] text-white'
                  : 'border-[#E5E7EB] dark:border-slate-700 text-[#111827] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </section>

      {/* 3. Notification Preferences */}
      <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-bold text-[#111827] dark:text-white">
            Notification Preferences
          </h2>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Choose which execution signals surface in your workspace.
          </p>
        </div>

        <div className="divide-y divide-[#E5E7EB] dark:divide-slate-800">
          {(
            [
              ['dailyDigest', 'Daily Action Digest', 'Morning summary of today’s priorities'],
              ['streakReminders', 'Consistency Reminders', 'Gentle nudge before your streak resets'],
              ['mentorInsights', 'AI Mentor Insights', 'Proactive suggestions when workload shifts'],
              ['milestoneAlerts', 'Milestone Checkpoints', 'Notifications when deadlines approach'],
            ] as const
          ).map(([key, title, desc]) => (
            <label
              key={key}
              className="flex items-center justify-between gap-4 py-3 cursor-pointer"
            >
              <div>
                <p className="text-sm font-semibold text-[#111827] dark:text-white">{title}</p>
                <p className="text-xs text-[#64748B] dark:text-slate-400">{desc}</p>
              </div>
              <input
                type="checkbox"
                checked={notifications[key]}
                onChange={(e) => {
                  const next = { ...notifications, [key]: e.target.checked };
                  setNotifications(next);
                  handleSaveProfile({ notifications: next });
                }}
                className="h-4 w-4 rounded border-slate-300 text-[#4F46E5] focus:ring-[#4F46E5]"
              />
            </label>
          ))}
        </div>
      </section>

      {/* 4. Privacy Controls */}
      <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-[#4F46E5] dark:text-indigo-400" />
          <h2 className="font-display text-base font-bold text-[#111827] dark:text-white">
            Privacy Controls
          </h2>
        </div>

        <div className="divide-y divide-[#E5E7EB] dark:divide-slate-800">
          <label className="flex items-center justify-between gap-4 py-3 cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-[#111827] dark:text-white">
                Share Goal Context with AI Mentor
              </p>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Allow AI Mentor to reference your active goals and task completion rate.
              </p>
            </div>
            <input
              type="checkbox"
              checked={privacy.mentorContextSharing}
              onChange={(e) => {
                const next = { ...privacy, mentorContextSharing: e.target.checked };
                setPrivacy(next);
                handleSaveProfile({ privacy: next });
              }}
              className="h-4 w-4 rounded border-slate-300 text-[#4F46E5] focus:ring-[#4F46E5]"
            />
          </label>
          <label className="flex items-center justify-between gap-4 py-3 cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-[#111827] dark:text-white">
                Track Progress & Consistency Trends
              </p>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Record daily focused minutes for your personal Progress Analytics charts.
              </p>
            </div>
            <input
              type="checkbox"
              checked={privacy.analyticsEnabled}
              onChange={(e) => {
                const next = { ...privacy, analyticsEnabled: e.target.checked };
                setPrivacy(next);
                handleSaveProfile({ privacy: next });
              }}
              className="h-4 w-4 rounded border-slate-300 text-[#4F46E5] focus:ring-[#4F46E5]"
            />
          </label>
        </div>
      </section>

      {/* 5. Password Management */}
      <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-bold text-[#111827] dark:text-white">
            Password Management
          </h2>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Update your account password (minimum 8 characters).
          </p>
        </div>

        <form onSubmit={handlePasswordChange} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Current password"
            className="rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 px-3.5 py-2.5 text-sm"
          />
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password"
            className="rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 px-3.5 py-2.5 text-sm"
          />
          <input
            type="password"
            value={confirmNewPassword}
            onChange={(e) => setConfirmNewPassword(e.target.value)}
            placeholder="Confirm new password"
            className="rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 px-3.5 py-2.5 text-sm"
          />
          <div className="sm:col-span-3 flex justify-end">
            <button
              type="submit"
              disabled={savingPassword}
              className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 px-4 py-2 text-xs font-semibold text-[#111827] dark:text-white"
            >
              {savingPassword && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Update Password
            </button>
          </div>
        </form>
      </section>

      {/* 6. Account Deletion */}
      <section className="rounded-2xl border border-red-200 dark:border-red-900/50 bg-red-50/50 dark:bg-red-950/20 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-bold text-red-700 dark:text-red-400">
            Delete Account
          </h2>
          <p className="text-xs text-red-600/80 dark:text-red-300/80 mt-0.5">
            Permanently remove your account, goals, roadmaps, and execution history.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setDeleteConfirmText('');
            setDeleteModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-4 py-2.5 text-xs font-semibold text-white shrink-0 self-start sm:self-auto"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Delete Account
        </button>
      </section>

      <AnimatePresence>
        {deleteModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => !deletingAccount && setDeleteModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl space-y-4"
            >
              <h3 className="font-display text-lg font-bold text-[#111827] dark:text-white">
                Confirm Account Deletion
              </h3>
              <p className="text-sm text-[#64748B] dark:text-slate-400">
                Type <span className="font-mono font-bold text-red-600">DELETE</span> below to
                permanently erase your DOIT account and all data.
              </p>
              <input
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="Type DELETE to confirm"
                className="w-full rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 px-3.5 py-2.5 text-sm font-mono"
              />
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setDeleteModalOpen(false)}
                  className="rounded-lg border border-[#E5E7EB] dark:border-slate-700 px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleteConfirmText !== 'DELETE' || deletingAccount}
                  onClick={handleDeleteAccount}
                  className="inline-flex items-center gap-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white"
                >
                  {deletingAccount && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Permanently Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
