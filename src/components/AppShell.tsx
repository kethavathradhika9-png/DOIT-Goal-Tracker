import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  BarChart3,
  Bell,
  Bot,
  CalendarCheck2,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  Rocket,
  Search,
  Settings,
  Target,
  X,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { apiRequest } from '../lib/api';
import type { AppPage, WorkspaceData } from '../types';

interface AppShellProps {
  token: string;
  workspace: WorkspaceData;
  activePage: AppPage;
  onNavigate: (page: AppPage) => void;
  onSelectGoalForRoadmap: (goalId: string) => void;
  onWorkspaceUpdate: (workspace: WorkspaceData) => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: AppPage; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'goals', label: 'My Goals', icon: Target },
  { id: 'roadmaps', label: 'Roadmaps', icon: Compass },
  { id: 'tasks', label: "Today's Tasks", icon: CalendarCheck2 },
  { id: 'mentor', label: 'AI Mentor', icon: Bot },
  { id: 'progress', label: 'Progress', icon: BarChart3 },
  { id: 'achievements', label: 'Achievements', icon: Award },
  { id: 'launch', label: 'Launch Guide', icon: Rocket },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const AppShell: React.FC<AppShellProps> = ({
  token,
  workspace,
  activePage,
  onNavigate,
  onSelectGoalForRoadmap,
  onWorkspaceUpdate,
  onSignOut,
  children,
}) => {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const unreadCount = workspace.notifications.filter((n) => !n.read).length;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { goals: [], tasks: [] };
    return {
      goals: workspace.goals
        .filter(
          (g) =>
            g.title.toLowerCase().includes(q) || g.category.toLowerCase().includes(q)
        )
        .slice(0, 4),
      tasks: workspace.tasks
        .filter(
          (t) =>
            t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)
        )
        .slice(0, 4),
    };
  }, [searchQuery, workspace.goals, workspace.tasks]);

  const handleMarkAllRead = async () => {
    try {
      const res = await apiRequest<{ workspace: WorkspaceData }>('/api/notifications/read-all', {
        method: 'POST',
        token,
      });
      onWorkspaceUpdate(res.workspace);
    } catch {
      // ignore silently
    }
  };

  const navContent = (
    <div className="flex flex-col h-full justify-between p-4">
      <div className="space-y-6">
        <div className="px-2 pt-1">
          <BrandMark size="md" />
        </div>

        <nav aria-label="Workspace Navigation" className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id);
                  setMobileDrawerOpen(false);
                }}
                className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#4F46E5] text-white shadow-xs'
                    : 'text-[#64748B] dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 hover:text-[#111827] dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Sidebar User Footer */}
      <div className="pt-4 border-t border-[#E5E7EB] dark:border-slate-800 space-y-2">
        <div className="flex items-center gap-3 px-2 py-1.5">
          <img
            src={workspace.user.avatarUrl}
            alt={workspace.user.name}
            referrerPolicy="no-referrer"
            className="h-8 w-8 rounded-full object-cover shrink-0 border border-[#E5E7EB] dark:border-slate-700"
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#111827] dark:text-white truncate">
              {workspace.user.name}
            </p>
            <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">
              {workspace.user.email}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#64748B] dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#0B0F19] text-[#111827] dark:text-slate-100">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-950 sticky top-0 h-screen">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 lg:hidden bg-black/50"
            onClick={() => setMobileDrawerOpen(false)}
          >
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="h-full w-64 bg-white dark:bg-slate-950 border-r border-[#E5E7EB] dark:border-slate-800"
            >
              <div className="flex justify-end px-4 pt-3 lg:hidden">
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Close sidebar"
                  className="p-1.5 text-[#64748B] hover:text-[#111827] dark:hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {navContent}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Right Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 border-b border-[#E5E7EB] dark:border-slate-800 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md px-4 sm:px-8 py-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                aria-label="Open navigation"
                className="lg:hidden p-2 rounded-lg text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Menu className="h-5 w-5" />
              </button>

              {/* Live Global Search */}
              <div className="relative w-full max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
                <input
                  type="search"
                  value={searchQuery}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search goals, roadmaps, or tasks..."
                  aria-label="Search workspace"
                  className="w-full rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 pl-9 pr-3.5 py-2 text-sm text-[#111827] dark:text-white placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                />

                {searchFocused && searchQuery.trim().length > 0 && (
                  <div className="absolute left-0 right-0 mt-2 rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl p-2 z-50 space-y-2">
                    {searchResults.goals.length === 0 && searchResults.tasks.length === 0 ? (
                      <p className="px-3 py-2 text-xs text-[#64748B]">
                        No matching goals or tasks found.
                      </p>
                    ) : (
                      <>
                        {searchResults.goals.length > 0 && (
                          <div>
                            <p className="px-2.5 py-1 text-[11px] font-semibold text-[#64748B]">
                              Goals
                            </p>
                            {searchResults.goals.map((g) => (
                              <button
                                key={g.id}
                                type="button"
                                onMouseDown={() => {
                                  onSelectGoalForRoadmap(g.id);
                                  onNavigate('roadmaps');
                                  setSearchQuery('');
                                }}
                                className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between"
                              >
                                <span className="font-medium truncate pr-2">{g.title}</span>
                                <span className="text-[#64748B] shrink-0">{g.category}</span>
                              </button>
                            ))}
                          </div>
                        )}
                        {searchResults.tasks.length > 0 && (
                          <div>
                            <p className="px-2.5 py-1 text-[11px] font-semibold text-[#64748B]">
                              Tasks
                            </p>
                            {searchResults.tasks.map((t) => (
                              <button
                                key={t.id}
                                type="button"
                                onMouseDown={() => {
                                  onNavigate('tasks');
                                  setSearchQuery('');
                                }}
                                className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between"
                              >
                                <span className="font-medium truncate pr-2">{t.title}</span>
                                <span className="font-mono text-[#64748B] shrink-0">
                                  {t.estimatedMinutes}m
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Right Controls: Notifications, Settings, Profile */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Notifications */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((v) => !v);
                    setProfileOpen(false);
                  }}
                  aria-label="Notifications"
                  className="relative p-2 rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 text-[#64748B] hover:text-[#111827] dark:hover:text-white transition-colors"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-[#4F46E5] text-[10px] font-mono font-bold text-white flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                <AnimatePresence>
                  {notifOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl p-3 z-50"
                    >
                      <div className="flex items-center justify-between px-2 pb-2 border-b border-[#E5E7EB] dark:border-slate-800">
                        <span className="text-xs font-bold text-[#111827] dark:text-white">
                          Notifications
                        </span>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={handleMarkAllRead}
                            className="text-[11px] font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="mt-2 max-h-72 overflow-y-auto divide-y divide-[#E5E7EB] dark:divide-slate-800">
                        {workspace.notifications.length === 0 ? (
                          <p className="p-3 text-xs text-[#64748B]">All caught up.</p>
                        ) : (
                          workspace.notifications.slice(0, 6).map((n) => (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => {
                                setNotifOpen(false);
                                if (n.targetPage) onNavigate(n.targetPage);
                              }}
                              className="w-full text-left px-2 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg transition-colors"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`text-xs font-semibold ${
                                    n.read
                                      ? 'text-[#64748B] dark:text-slate-400'
                                      : 'text-[#111827] dark:text-white'
                                  }`}
                                >
                                  {n.title}
                                </span>
                                <span className="text-[11px] text-[#64748B] shrink-0">
                                  {n.timeAgo}
                                </span>
                              </div>
                              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5 leading-snug">
                                {n.detail}
                              </p>
                            </button>
                          ))
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Quick Settings Button */}
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                aria-label="Open Settings"
                className="hidden sm:inline-flex p-2 rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 text-[#64748B] hover:text-[#111827] dark:hover:text-white transition-colors"
              >
                <Settings className="h-4 w-4" />
              </button>

              {/* Profile Menu */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen((v) => !v);
                    setNotifOpen(false);
                  }}
                  className="flex items-center gap-2 rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 pl-1.5 pr-3 py-1 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <img
                    src={workspace.user.avatarUrl}
                    alt={workspace.user.name}
                    referrerPolicy="no-referrer"
                    className="h-6 w-6 rounded-full object-cover"
                  />
                  <span className="hidden sm:inline text-xs font-semibold text-[#111827] dark:text-white max-w-[120px] truncate">
                    {workspace.user.name.split(' ')[0]}
                  </span>
                </button>

                <AnimatePresence>
                  {profileOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 mt-2 w-52 rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl p-1.5 z-50 text-xs"
                    >
                      <div className="px-2.5 py-2 border-b border-[#E5E7EB] dark:border-slate-800 mb-1">
                        <p className="font-semibold text-[#111827] dark:text-white truncate">
                          {workspace.user.name}
                        </p>
                        <p className="text-[#64748B] truncate">{workspace.user.roleTitle}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          onNavigate('settings');
                        }}
                        className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 font-medium"
                      >
                        Account & Preferences
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          onNavigate('achievements');
                        }}
                        className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 font-medium"
                      >
                        Achievements
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          onSignOut();
                        }}
                        className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 text-red-600 dark:text-red-400 font-medium"
                      >
                        Sign Out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
