import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { computeGoalProgress } from '../lib/api';
import type { WorkspaceData } from '../types';

interface AnalyticsPageProps {
  workspace: WorkspaceData;
}

export const AnalyticsPage: React.FC<AnalyticsPageProps> = ({ workspace }) => {
  const [range, setRange] = useState<'7d' | '14d'>('14d');

  const activitySlice = useMemo(
    () => (range === '7d' ? workspace.activityHistory.slice(-7) : workspace.activityHistory),
    [workspace.activityHistory, range]
  );

  const dailyRateData = useMemo(
    () =>
      activitySlice.map((d) => ({
        date: d.date.slice(5),
        label: d.label,
        rate:
          d.plannedCount > 0
            ? Math.min(100, Math.round((d.completedCount / d.plannedCount) * 100))
            : d.completedCount > 0
              ? 100
              : 0,
        completed: d.completedCount,
        planned: d.plannedCount,
        minutes: d.minutesFocused,
      })),
    [activitySlice]
  );

  const weeklyComparisonData = useMemo(
    () =>
      workspace.activityHistory.slice(-7).map((d) => ({
        day: d.label,
        completed: d.completedCount,
        planned: d.plannedCount,
      })),
    [workspace.activityHistory]
  );

  const monthlyRollupData = useMemo(() => {
    const history = workspace.activityHistory;
    const week1 = history.slice(0, 4).reduce((s, d) => s + d.completedCount, 0);
    const week2 = history.slice(4, 7).reduce((s, d) => s + d.completedCount, 0);
    const week3 = history.slice(7, 11).reduce((s, d) => s + d.completedCount, 0);
    const week4 = history.slice(11).reduce((s, d) => s + d.completedCount, 0);
    return [
      { period: 'Wk 1', tasks: week1 },
      { period: 'Wk 2', tasks: week2 },
      { period: 'Wk 3', tasks: week3 },
      { period: 'Wk 4 (Current)', tasks: week4 },
    ];
  }, [workspace.activityHistory]);

  const goalWiseData = useMemo(
    () =>
      workspace.goals.map((g) => ({
        name: g.title.length > 26 ? `${g.title.slice(0, 26)}…` : g.title,
        progress: computeGoalProgress(g, workspace.tasks),
        category: g.category,
      })),
    [workspace.goals, workspace.tasks]
  );

  const milestoneStats = useMemo(() => {
    const total = workspace.goals.reduce((s, g) => s + g.milestones.length, 0);
    const completed = workspace.goals.reduce(
      (s, g) => s + g.milestones.filter((m) => m.completed).length,
      0
    );
    const remaining = Math.max(0, total - completed);
    return {
      total,
      completed,
      remaining,
      chart: [
        { name: 'Completed', value: completed, color: '#16A34A' },
        { name: 'Remaining', value: remaining, color: '#E5E7EB' },
      ],
    };
  }, [workspace.goals]);

  const avgCompletionRate = useMemo(() => {
    const activeDays = dailyRateData.filter((d) => d.planned > 0 || d.completed > 0);
    if (activeDays.length === 0) return 0;
    return Math.round(
      activeDays.reduce((s, d) => s + d.rate, 0) / activeDays.length
    );
  }, [dailyRateData]);

  const totalMinutesWindow = useMemo(
    () => dailyRateData.reduce((s, d) => s + d.minutes, 0),
    [dailyRateData]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827] dark:text-white">
            Progress Analytics
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            Completion velocity, consistency trends, and milestone coverage across your goals.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800 self-start">
          <button
            type="button"
            onClick={() => setRange('7d')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              range === '7d'
                ? 'bg-white dark:bg-slate-950 text-[#111827] dark:text-white shadow-xs'
                : 'text-[#64748B] dark:text-slate-400'
            }`}
          >
            Last 7 Days
          </button>
          <button
            type="button"
            onClick={() => setRange('14d')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              range === '14d'
                ? 'bg-white dark:bg-slate-950 text-[#111827] dark:text-white shadow-xs'
                : 'text-[#64748B] dark:text-slate-400'
            }`}
          >
            Last 14 Days
          </button>
        </div>
      </div>

      {/* Top Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Daily Completion Rate',
            value: `${avgCompletionRate}%`,
            sub: `Average over ${range === '7d' ? '7' : '14'} days`,
          },
          {
            label: 'Focused Execution Time',
            value: `${totalMinutesWindow}m`,
            sub: `${Math.round(totalMinutesWindow / 60)}h ${totalMinutesWindow % 60}m logged`,
          },
          {
            label: 'Milestone Completion',
            value: `${milestoneStats.completed}/${milestoneStats.total}`,
            sub:
              milestoneStats.total > 0
                ? `${Math.round((milestoneStats.completed / milestoneStats.total) * 100)}% milestones hit`
                : 'No milestones yet',
          },
          {
            label: 'Consistency Streak',
            value: `${workspace.metrics.currentStreakDays} days`,
            sub: 'Active consecutive days',
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
          >
            <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">{item.label}</p>
            <p className="mt-2 font-display text-3xl font-bold font-mono tabular-nums text-[#111827] dark:text-white">
              {item.value}
            </p>
            <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">{item.sub}</p>
          </div>
        ))}
      </div>

      {/* Charts Row 1: Daily Completion Rate + Weekly Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Completion Rate */}
        <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#111827] dark:text-white">
              Daily Completion Rate (%)
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              Percentage of planned daily actions completed
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyRateData} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="rateGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                />
                <YAxis
                  domain={[0, 100]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E5E7EB',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="rate"
                  name="Completion %"
                  stroke="#4F46E5"
                  strokeWidth={2.5}
                  fill="url(#rateGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Weekly Progress */}
        <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#111827] dark:text-white">
              Weekly Progress (Planned vs Completed)
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              7-day task volume comparison
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={weeklyComparisonData}
                margin={{ top: 8, right: 12, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E5E7EB',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="planned"
                  name="Planned"
                  fill="#CBD5E1"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={22}
                />
                <Bar
                  dataKey="completed"
                  name="Completed"
                  fill="#2563EB"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={22}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Charts Row 2: Monthly Progress + Consistency Trends */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Progress */}
        <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#111827] dark:text-white">
              Monthly Progress Rollup
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              Tasks completed across weekly intervals
            </p>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={monthlyRollupData}
                margin={{ top: 8, right: 12, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis
                  dataKey="period"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E5E7EB',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="tasks"
                  name="Tasks Completed"
                  fill="#8B5CF6"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={42}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Consistency Trends (Focused Minutes) */}
        <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#111827] dark:text-white">
              Consistency Trends (Focused Minutes)
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              Daily deep execution minutes sustained over time
            </p>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyRateData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="minsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16A34A" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#16A34A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E5E7EB',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="minutes"
                  name="Minutes Focused"
                  stroke="#16A34A"
                  strokeWidth={2.5}
                  fill="url(#minsGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Row 3: Goal-Wise Progress + Milestone Completion */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#111827] dark:text-white">
              Goal-Wise Progress
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              Combined milestone and task completion per goal
            </p>
          </div>

          {goalWiseData.length === 0 ? (
            <p className="text-sm text-[#64748B] py-8 text-center">
              Create goals to compare progress across ambitions.
            </p>
          ) : (
            <div className="space-y-4">
              {goalWiseData.map((g) => (
                <div key={g.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#111827] dark:text-white">
                      {g.name}{' '}
                      <span className="font-normal text-[#64748B]">· {g.category}</span>
                    </span>
                    <span className="font-mono tabular-nums font-bold text-[#4F46E5] dark:text-indigo-400">
                      {g.progress}%
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#4F46E5]"
                      style={{ width: `${g.progress}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#111827] dark:text-white">
              Milestone Completion
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              Checkpoints reached across all roadmaps
            </p>
          </div>

          {milestoneStats.total === 0 ? (
            <p className="text-sm text-[#64748B] py-8 text-center">No milestones tracked yet.</p>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="h-44 w-44 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={milestoneStats.chart}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={50}
                      outerRadius={72}
                      paddingAngle={3}
                    >
                      {milestoneStats.chart.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-xs text-[#64748B]">Completed Milestones</p>
                  <p className="font-mono text-2xl font-bold tabular-nums text-[#16A34A]">
                    {milestoneStats.completed}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Remaining Milestones</p>
                  <p className="font-mono text-2xl font-bold tabular-nums text-[#111827] dark:text-white">
                    {milestoneStats.remaining}
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
