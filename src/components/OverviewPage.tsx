import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  apiRequest,
  computeGoalProgress,
  formatShortDate,
  getGreeting,
  todayISO,
} from '../lib/api';
import type { AppPage, Task, WorkspaceData } from '../types';

interface OverviewPageProps {
  token: string;
  workspace: WorkspaceData;
  onWorkspaceUpdate: (workspace: WorkspaceData) => void;
  onNavigate: (page: AppPage) => void;
  onOpenRoadmap: (goalId: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  token,
  workspace,
  onWorkspaceUpdate,
  onNavigate,
  onOpenRoadmap,
  onNotify,
}) => {
  const [refreshingInsights, setRefreshingInsights] = useState(false);
  const [quickTaskTitle, setQuickTaskTitle] = useState('');
  const [quickTaskGoalId, setQuickTaskGoalId] = useState(workspace.goals[0]?.id || '');
  const [addingTask, setAddingTask] = useState(false);
  const [showQuickAdd, setShowQuickAdd] = useState(false);

  const today = todayISO();
  const todaysTasks = workspace.tasks.filter((t) => t.scheduledDate === today);
  const activeGoals = workspace.goals.filter((g) => g.status === 'active');
  const last7Days = workspace.activityHistory.slice(-7);

  const handleToggleTask = async (task: Task) => {
    const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
    try {
      const res = await apiRequest<{ workspace: WorkspaceData }>(`/api/tasks/${task.id}`, {
        method: 'PUT',
        token,
        body: { status: nextStatus },
      });
      onWorkspaceUpdate(res.workspace);
      if (nextStatus === 'completed') {
        onNotify('success', `Completed: ${task.title}`);
      }
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to update task.');
    }
  };

  const handleAddQuickTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTaskTitle.trim()) return;
    const goalId = quickTaskGoalId || workspace.goals[0]?.id;
    if (!goalId) {
      onNotify('info', 'Create a goal first so tasks stay linked to your roadmap.');
      onNavigate('goals');
      return;
    }
    setAddingTask(true);
    try {
      const res = await apiRequest<{ workspace: WorkspaceData }>('/api/tasks', {
        method: 'POST',
        token,
        body: {
          title: quickTaskTitle.trim(),
          goalId,
          estimatedMinutes: 30,
          priority: 'Medium',
          timeOfDay: 'Morning',
          scheduledDate: today,
        },
      });
      onWorkspaceUpdate(res.workspace);
      setQuickTaskTitle('');
      setShowQuickAdd(false);
      onNotify('success', 'Task added to today’s schedule.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to add task.');
    } finally {
      setAddingTask(false);
    }
  };

  const handleRefreshInsights = async () => {
    setRefreshingInsights(true);
    try {
      const res = await apiRequest<{ insights: WorkspaceData['insights'] }>('/api/ai/insights', {
        method: 'POST',
        token,
      });
      onWorkspaceUpdate({ ...workspace, insights: res.insights });
      onNotify('success', 'AI insights updated from your latest progress.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to refresh insights.');
    } finally {
      setRefreshingInsights(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827] dark:text-white">
            {getGreeting(workspace.user.name)}
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            Every small action moves you closer to your goal.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('goals')}
            className="inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] px-4 py-2.5 text-xs font-semibold text-white transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            New Goal
          </button>
          <button
            type="button"
            onClick={() => onNavigate('mentor')}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-4 py-2.5 text-xs font-semibold text-[#111827] dark:text-white transition-colors whitespace-nowrap"
          >
            Ask AI Mentor
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Active Goals',
            value: String(workspace.metrics.activeGoalsCount),
            sub: `${workspace.goals.length} total goals`,
          },
          {
            label: 'Tasks Completed',
            value: String(workspace.metrics.tasksCompletedTotal),
            sub: `${workspace.metrics.tasksCompletedToday}/${workspace.metrics.tasksTotalToday} done today`,
          },
          {
            label: 'Current Consistency',
            value: `${workspace.metrics.currentStreakDays} days`,
            sub: 'Consecutive active streak',
          },
          {
            label: 'Overall Progress',
            value: `${workspace.metrics.overallProgressPercent}%`,
            sub: 'Across active roadmaps',
          },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
          >
            <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">{card.label}</p>
            <p className="mt-2 font-display text-3xl font-bold font-mono tabular-nums text-[#111827] dark:text-white">
              {card.value}
            </p>
            <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">{card.sub}</p>
          </div>
        ))}
      </div>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 Cols: Today's Tasks + My Goals */}
        <div className="lg:col-span-7 space-y-6">
          {/* TODAY'S TASKS */}
          <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E7EB] dark:border-slate-800">
              <div>
                <h2 className="font-display text-base font-bold text-[#111827] dark:text-white">
                  Today’s Tasks
                </h2>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  {workspace.metrics.tasksCompletedToday} of {todaysTasks.length} actions completed
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowQuickAdd((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-[#111827] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Task
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('tasks')}
                  className="text-xs font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline px-2"
                >
                  Focus View →
                </button>
              </div>
            </div>

            {showQuickAdd && (
              <form
                onSubmit={handleAddQuickTask}
                className="px-6 py-3.5 bg-[#F8FAFC] dark:bg-slate-950/60 border-b border-[#E5E7EB] dark:border-slate-800 flex flex-col sm:flex-row gap-2.5"
              >
                <input
                  type="text"
                  value={quickTaskTitle}
                  onChange={(e) => setQuickTaskTitle(e.target.value)}
                  placeholder="Add an actionable task for today..."
                  className="flex-1 rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                />
                {workspace.goals.length > 0 && (
                  <select
                    value={quickTaskGoalId || workspace.goals[0].id}
                    onChange={(e) => setQuickTaskGoalId(e.target.value)}
                    className="rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs text-[#111827] dark:text-white"
                  >
                    {workspace.goals.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="submit"
                  disabled={addingTask}
                  className="rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap"
                >
                  {addingTask ? 'Saving...' : 'Save'}
                </button>
              </form>
            )}

            {todaysTasks.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-sm font-medium text-[#111827] dark:text-white">
                  No tasks scheduled for today yet.
                </p>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  Add a daily action or generate an AI roadmap from your goals.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('tasks')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white"
                >
                  Plan Today’s Actions
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#E5E7EB] dark:divide-slate-800">
                {todaysTasks.map((task) => {
                  const done = task.status === 'completed';
                  const statusLabel =
                    task.status === 'completed'
                      ? 'Completed'
                      : task.status === 'in_progress'
                        ? 'In Progress'
                        : 'Pending';
                  const statusColor =
                    task.status === 'completed'
                      ? 'text-[#16A34A]'
                      : task.status === 'in_progress'
                        ? 'text-[#2563EB] dark:text-blue-400'
                        : 'text-[#64748B] dark:text-slate-400';

                  return (
                    <div
                      key={task.id}
                      className="px-6 py-4 flex items-start gap-3.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleTask(task)}
                        aria-label={`Mark ${task.title} as ${done ? 'pending' : 'completed'}`}
                        className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          done
                            ? 'bg-[#16A34A] border-[#16A34A] text-white'
                            : 'border-slate-300 dark:border-slate-600 hover:border-[#4F46E5]'
                        }`}
                      >
                        {done && <Check className="h-3.5 w-3.5" />}
                      </button>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p
                            className={`text-sm font-semibold ${
                              done
                                ? 'line-through text-[#64748B] dark:text-slate-500'
                                : 'text-[#111827] dark:text-white'
                            }`}
                          >
                            {task.title}
                          </p>
                          <span className={`text-xs font-semibold ${statusColor}`}>
                            {statusLabel}
                          </span>
                        </div>
                        {task.description && (
                          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5 line-clamp-1">
                            {task.description}
                          </p>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#64748B] dark:text-slate-400">
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                            <Clock className="h-3 w-3" />
                            {task.estimatedMinutes}m
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              task.priority === 'High'
                                ? 'font-semibold text-amber-700 dark:text-amber-400'
                                : ''
                            }
                          >
                            {task.priority} Priority
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{task.timeOfDay}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* MY GOALS */}
          <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-[#111827] dark:text-white">
                  My Goals
                </h2>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  Active milestones and upcoming next actions
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('goals')}
                className="text-xs font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline"
              >
                Manage All →
              </button>
            </div>

            {activeGoals.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E5E7EB] dark:border-slate-700 p-8 text-center space-y-3">
                <Target className="h-6 w-6 text-[#64748B] mx-auto" />
                <p className="text-sm font-semibold text-[#111827] dark:text-white">
                  No active goals yet
                </p>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  Create your first goal to unlock roadmaps and daily actions.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('goals')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white"
                >
                  Create Your First Goal
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {activeGoals.slice(0, 3).map((goal) => {
                  const pct = computeGoalProgress(goal, workspace.tasks);
                  const doneMs = goal.milestones.filter((m) => m.completed).length;
                  const nextTask = workspace.tasks.find(
                    (t) => t.goalId === goal.id && t.status !== 'completed'
                  );
                  const nextMs = goal.milestones.find((m) => !m.completed);

                  return (
                    <div
                      key={goal.id}
                      onClick={() => onOpenRoadmap(goal.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') onOpenRoadmap(goal.id);
                      }}
                      className="cursor-pointer rounded-xl border border-[#E5E7EB] dark:border-slate-800 p-4 hover:border-[#4F46E5]/50 transition-colors space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs text-[#64748B] dark:text-slate-400">
                            {goal.category} · Due {formatShortDate(goal.deadline)}
                          </p>
                          <h3 className="text-sm font-bold text-[#111827] dark:text-white mt-0.5">
                            {goal.title}
                          </h3>
                        </div>
                        <span className="font-mono tabular-nums text-xs font-bold text-[#4F46E5] dark:text-indigo-400">
                          {pct}%
                        </span>
                      </div>

                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#4F46E5] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B] dark:text-slate-400">
                        <span className="font-mono tabular-nums">
                          {doneMs}/{goal.milestones.length} milestones completed
                        </span>
                        <span className="truncate max-w-xs">
                          Next: {nextTask?.title || nextMs?.title || 'Ready for final review'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right 5 Cols: Weekly Activity Chart + AI Insight Card */}
        <div className="lg:col-span-5 space-y-6">
          {/* WEEKLY ACTIVITY */}
          <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-[#111827] dark:text-white">
                  Weekly Activity
                </h2>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  Completed tasks across the last 7 days
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('progress')}
                className="text-xs font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline"
              >
                Full Analytics →
              </button>
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={last7Days} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#64748B', fontSize: 12 }}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#64748B', fontSize: 12 }}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(79, 70, 229, 0.08)' }}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E5E7EB',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="completedCount"
                    name="Completed Tasks"
                    fill="#4F46E5"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={32}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* AI INSIGHT CARD */}
          <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#4F46E5] dark:text-indigo-400" />
                <h2 className="font-display text-base font-bold text-[#111827] dark:text-white">
                  AI Insights
                </h2>
              </div>
              <button
                type="button"
                onClick={handleRefreshInsights}
                disabled={refreshingInsights}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] dark:border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-[#111827] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors"
              >
                {refreshingInsights ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                Refresh
              </button>
            </div>

            {workspace.insights.length === 0 ? (
              <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-950 p-4 text-xs text-[#64748B] dark:text-slate-400 space-y-2">
                <p>
                  Click Refresh to analyze your active goals and generate personalized execution
                  insights.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {workspace.insights.map((ins) => (
                  <div
                    key={ins.id}
                    className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-xs font-bold text-[#111827] dark:text-white">
                        {ins.title}
                      </h3>
                      <span className="text-[11px] font-mono font-semibold text-[#16A34A] shrink-0">
                        {ins.impact}
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
                      {ins.recommendation}
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate(ins.targetPage)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline"
                    >
                      {ins.actionLabel}
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
