import React, { useState } from 'react';
import { Award, CheckCircle2, Compass, Flame, Flag, Lock, Target, Zap } from 'lucide-react';
import { formatShortDate } from '../lib/api';
import type { WorkspaceData } from '../types';

interface AchievementsPageProps {
  workspace: WorkspaceData;
}

function getBadgeIcon(id: string) {
  switch (id) {
    case 'first-step':
      return Zap;
    case 'first-goal':
      return Target;
    case 'consistency-starter':
    case 'seven-day-progress':
      return Flame;
    case 'milestone-master':
      return Flag;
    case 'goal-achiever':
      return Award;
    case 'roadmap-architect':
      return Compass;
    default:
      return CheckCircle2;
  }
}

export const AchievementsPage: React.FC<AchievementsPageProps> = ({ workspace }) => {
  const [filter, setFilter] = useState<'all' | 'unlocked' | 'in_progress'>('all');

  const unlockedCount = workspace.achievements.filter((a) => a.unlocked).length;
  const filtered = workspace.achievements.filter((a) => {
    if (filter === 'unlocked') return a.unlocked;
    if (filter === 'in_progress') return !a.unlocked;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827] dark:text-white">
            Achievements
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            Milestones earned automatically from your verified daily execution and consistency.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <span className="font-mono text-xl font-bold tabular-nums text-[#4F46E5] dark:text-indigo-400">
              {unlockedCount}/{workspace.achievements.length}
            </span>
            <p className="text-xs text-[#64748B] dark:text-slate-400">Badges Unlocked</p>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800">
        {(
          [
            ['all', 'All Badges'],
            ['unlocked', 'Unlocked'],
            ['in_progress', 'In Progress'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filter === key
                ? 'bg-white dark:bg-slate-950 text-[#111827] dark:text-white shadow-xs'
                : 'text-[#64748B] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Badges Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((ach) => {
          const Icon = getBadgeIcon(ach.id);
          const pct = Math.min(
            100,
            Math.round((ach.progressCurrent / Math.max(1, ach.progressTarget)) * 100)
          );

          return (
            <div
              key={ach.id}
              className={`rounded-2xl border p-6 flex flex-col justify-between gap-5 transition-colors ${
                ach.unlocked
                  ? 'border-[#4F46E5]/30 bg-white dark:bg-slate-900'
                  : 'border-[#E5E7EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`h-11 w-11 rounded-xl flex items-center justify-center border ${
                      ach.unlocked
                        ? 'bg-[#4F46E5] border-[#4F46E5] text-white'
                        : 'bg-white dark:bg-slate-800 border-[#E5E7EB] dark:border-slate-700 text-[#64748B]'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${
                      ach.unlocked
                        ? 'text-[#16A34A]'
                        : 'text-[#64748B] dark:text-slate-400'
                    }`}
                  >
                    {!ach.unlocked && <Lock className="h-3 w-3" />}
                    {ach.unlocked ? 'Unlocked' : ach.tier}
                  </span>
                </div>

                <div>
                  <h2 className="font-display text-base font-bold text-[#111827] dark:text-white">
                    {ach.title}
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1 leading-relaxed">
                    {ach.description}
                  </p>
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-[#E5E7EB] dark:border-slate-800">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#64748B] dark:text-slate-400">{ach.criteria}</span>
                  <span className="font-mono tabular-nums font-semibold text-[#111827] dark:text-white">
                    {ach.progressCurrent}/{ach.progressTarget}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      ach.unlocked ? 'bg-[#16A34A]' : 'bg-[#4F46E5]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                {ach.unlocked && ach.unlockedAt && (
                  <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                    Earned {formatShortDate(ach.unlockedAt.slice(0, 10))}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
