import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  Calendar,
  Check,
  Clock,
  Edit3,
  Loader2,
  RefreshCw,
  X,
} from 'lucide-react';
import { apiRequest, computeGoalProgress, formatShortDate } from '../lib/api';
import type { Task, TaskPriority, TaskTimeOfDay, WorkspaceData } from '../types';

interface RoadmapPageProps {
  token: string;
  workspace: WorkspaceData;
  selectedGoalId: string | null;
  onSelectGoalId: (goalId: string) => void;
  onWorkspaceUpdate: (workspace: WorkspaceData) => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const RoadmapPage: React.FC<RoadmapPageProps> = ({
  token,
  workspace,
  selectedGoalId,
  onSelectGoalId,
  onWorkspaceUpdate,
  onNotify,
}) => {
  const [regenerating, setRegenerating] = useState(false);
  const [editingDeadline, setEditingDeadline] = useState(false);
  const [deadlineDraft, setDeadlineDraft] = useState('');
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [taskTitleDraft, setTaskTitleDraft] = useState('');
  const [taskDateDraft, setTaskDateDraft] = useState('');
  const [taskSlotDraft, setTaskSlotDraft] = useState<TaskTimeOfDay>('Morning');
  const [taskPriorityDraft, setTaskPriorityDraft] = useState<TaskPriority>('Medium');
  const [taskMinutesDraft, setTaskMinutesDraft] = useState(30);

  const activeGoal =
    workspace.goals.find((g) => g.id === selectedGoalId) || workspace.goals[0] || null;

  useEffect(() => {
    if (activeGoal) {
      setDeadlineDraft(activeGoal.deadline);
    }
  }, [activeGoal?.id, activeGoal?.deadline]);

  if (!activeGoal) {
    return (
      <div className="rounded-2xl border border-dashed border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-900 p-12 text-center space-y-3">
        <h1 className="font-display text-xl font-bold text-[#111827] dark:text-white">
          No Roadmaps Yet
        </h1>
        <p className="text-sm text-[#64748B] dark:text-slate-400">
          Create a goal in My Goals to generate an interactive milestone roadmap.
        </p>
      </div>
    );
  }

  const goalTasks = workspace.tasks.filter((t) => t.goalId === activeGoal.id);
  const completionPct = computeGoalProgress(activeGoal, workspace.tasks);

  const handleToggleMilestone = async (milestoneId: string) => {
    const updated = activeGoal.milestones.map((m) =>
      m.id === milestoneId ? { ...m, completed: !m.completed } : m
    );
    try {
      const res = await apiRequest<{ workspace: WorkspaceData }>(`/api/goals/${activeGoal.id}`, {
        method: 'PUT',
        token,
        body: { milestones: updated },
      });
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to update milestone.');
    }
  };

  const handleToggleWeeklyObj = async (objId: string) => {
    const updated = activeGoal.weeklyObjectives.map((w) =>
      w.id === objId ? { ...w, completed: !w.completed } : w
    );
    try {
      const res = await apiRequest<{ workspace: WorkspaceData }>(`/api/goals/${activeGoal.id}`, {
        method: 'PUT',
        token,
        body: { weeklyObjectives: updated },
      });
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to update objective.');
    }
  };

  const handleSaveDeadline = async () => {
    if (!deadlineDraft) return;
    try {
      const res = await apiRequest<{ workspace: WorkspaceData }>(`/api/goals/${activeGoal.id}`, {
        method: 'PUT',
        token,
        body: { deadline: deadlineDraft },
      });
      onWorkspaceUpdate(res.workspace);
      setEditingDeadline(false);
      onNotify('success', 'Target deadline updated.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to update deadline.');
    }
  };

  const handleRegeneratePlan = async () => {
    setRegenerating(true);
    try {
      const res = await apiRequest<{ workspace: WorkspaceData }>('/api/ai/roadmap', {
        method: 'POST',
        token,
        body: {
          goalId: activeGoal.id,
          goalTitle: activeGoal.title,
          description: activeGoal.description,
          category: activeGoal.category,
          startingPoint: activeGoal.startingPoint,
          dailyMinutes: activeGoal.dailyMinutes,
          deadline: activeGoal.deadline,
        },
      });
      onWorkspaceUpdate(res.workspace);
      onNotify('success', 'Roadmap regenerated with fresh milestones and daily actions.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to regenerate roadmap.');
    } finally {
      setRegenerating(false);
    }
  };

  const handleToggleTask = async (task: Task) => {
    const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
    try {
      const res = await apiRequest<{ workspace: WorkspaceData }>(`/api/tasks/${task.id}`, {
        method: 'PUT',
        token,
        body: { status: nextStatus },
      });
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to update task.');
    }
  };

  const openTaskEditor = (task: Task) => {
    setEditingTask(task);
    setTaskTitleDraft(task.title);
    setTaskDateDraft(task.scheduledDate);
    setTaskSlotDraft(task.timeOfDay);
    setTaskPriorityDraft(task.priority);
    setTaskMinutesDraft(task.estimatedMinutes);
  };

  const handleSaveTaskEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask) return;
    try {
      const res = await apiRequest<{ workspace: WorkspaceData }>(`/api/tasks/${editingTask.id}`, {
        method: 'PUT',
        token,
        body: {
          title: taskTitleDraft.trim(),
          scheduledDate: taskDateDraft,
          timeOfDay: taskSlotDraft,
          priority: taskPriorityDraft,
          estimatedMinutes: taskMinutesDraft,
        },
      });
      onWorkspaceUpdate(res.workspace);
      setEditingTask(null);
      onNotify('success', 'Activity updated and rescheduled.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to update activity.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Goal Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827] dark:text-white">
            AI Roadmap
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            Structured milestones, weekly objectives, and daily actions tailored to your pace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={activeGoal.id}
            onChange={(e) => onSelectGoalId(e.target.value)}
            aria-label="Select goal roadmap"
            className="rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm font-semibold text-[#111827] dark:text-white max-w-xs"
          >
            {workspace.goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleRegeneratePlan}
            disabled={regenerating}
            className="inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-60 px-4 py-2.5 text-xs font-semibold text-white transition-colors whitespace-nowrap"
          >
            {regenerating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            {regenerating ? 'Regenerating...' : 'Regenerate AI Plan'}
          </button>
        </div>
      </div>

      {/* Main Goal Overview Strip */}
      <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-medium text-[#4F46E5] dark:text-indigo-400">
              {activeGoal.category} · {activeGoal.estimatedTimeline} · {activeGoal.dailyMinutes}m/day
            </p>
            <h2 className="font-display text-xl font-bold text-[#111827] dark:text-white">
              {activeGoal.title}
            </h2>
            <p className="text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
              {activeGoal.description}
            </p>
          </div>

          <div className="flex flex-col sm:items-end gap-2 shrink-0">
            <div className="text-left sm:text-right">
              <span className="font-display text-3xl font-extrabold font-mono tabular-nums text-[#111827] dark:text-white">
                {completionPct}%
              </span>
              <p className="text-xs text-[#64748B] dark:text-slate-400">Roadmap Completion</p>
            </div>

            {editingDeadline ? (
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={deadlineDraft}
                  onChange={(e) => setDeadlineDraft(e.target.value)}
                  className="rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={handleSaveDeadline}
                  className="rounded-lg bg-[#16A34A] px-2.5 py-1 text-xs font-semibold text-white"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setEditingDeadline(false)}
                  className="text-xs text-[#64748B]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setEditingDeadline(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#4F46E5] dark:text-slate-400 dark:hover:text-indigo-400"
              >
                <Calendar className="h-3.5 w-3.5" />
                Target Deadline: {formatShortDate(activeGoal.deadline)} (Adjust)
              </button>
            )}
          </div>
        </div>

        <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-[#4F46E5] transition-all duration-300"
            style={{ width: `${completionPct}%` }}
          />
        </div>
      </section>

      {/* Main Content Split: Milestones Timeline + Weekly Objectives & Resources */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Milestones Timeline + Daily Activities */}
        <div className="lg:col-span-7 space-y-6">
          {/* Milestones */}
          <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
            <h3 className="font-display text-base font-bold text-[#111827] dark:text-white">
              Milestones Timeline
            </h3>

            {activeGoal.milestones.length === 0 ? (
              <p className="text-sm text-[#64748B]">
                Click Regenerate AI Plan above to populate structured milestones.
              </p>
            ) : (
              <div className="relative space-y-4 pl-6 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-px before:bg-[#E5E7EB] dark:before:bg-slate-800">
                {activeGoal.milestones.map((ms, idx) => (
                  <div key={ms.id} className="relative">
                    <button
                      type="button"
                      onClick={() => handleToggleMilestone(ms.id)}
                      aria-label={`Toggle milestone ${ms.title}`}
                      className={`absolute -left-6 top-1 h-6 w-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                        ms.completed
                          ? 'bg-[#16A34A] border-[#16A34A] text-white'
                          : 'bg-white dark:bg-slate-900 border-[#4F46E5] text-[#4F46E5]'
                      }`}
                    >
                      {ms.completed ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <span className="text-[10px] font-mono font-bold">{idx + 1}</span>
                      )}
                    </button>

                    <div className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 p-4 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`text-sm font-bold ${
                            ms.completed
                              ? 'line-through text-[#64748B]'
                              : 'text-[#111827] dark:text-white'
                          }`}
                        >
                          {ms.title}
                        </span>
                        <span className="text-xs font-mono text-[#64748B] dark:text-slate-400">
                          Due {formatShortDate(ms.dueDate)}
                        </span>
                      </div>
                      <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
                        {ms.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Daily Activities */}
          <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E7EB] dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#111827] dark:text-white">
                Daily Activities
              </h3>
              <span className="text-xs font-mono tabular-nums text-[#64748B]">
                {goalTasks.filter((t) => t.status === 'completed').length}/{goalTasks.length} done
              </span>
            </div>
            {goalTasks.length === 0 ? (
              <p className="p-6 text-sm text-[#64748B]">No activities linked to this goal yet.</p>
            ) : (
              <div className="divide-y divide-[#E5E7EB] dark:divide-slate-800">
                {goalTasks.map((task) => {
                  const done = task.status === 'completed';
                  return (
                    <div
                      key={task.id}
                      className="px-6 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => handleToggleTask(task)}
                          className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 ${
                            done
                              ? 'bg-[#16A34A] border-[#16A34A] text-white'
                              : 'border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          {done && <Check className="h-3.5 w-3.5" />}
                        </button>
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-medium ${
                              done
                                ? 'line-through text-[#64748B]'
                                : 'text-[#111827] dark:text-white'
                            }`}
                          >
                            {task.title}
                          </p>
                          <p className="text-xs text-[#64748B] dark:text-slate-400 font-mono tabular-nums mt-0.5">
                            {formatShortDate(task.scheduledDate)} · {task.timeOfDay} ·{' '}
                            {task.estimatedMinutes}m · {task.priority}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => openTaskEditor(task)}
                        aria-label={`Edit or reschedule ${task.title}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-[#64748B] hover:text-[#111827] dark:hover:text-white shrink-0"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right 5 Cols: Weekly Objectives + Recommended Resources */}
        <div className="lg:col-span-5 space-y-6">
          {/* Weekly Objectives */}
          <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-[#111827] dark:text-white">
              Weekly Objectives
            </h3>
            {activeGoal.weeklyObjectives.length === 0 ? (
              <p className="text-xs text-[#64748B]">No weekly objectives configured.</p>
            ) : (
              <div className="space-y-2.5">
                {activeGoal.weeklyObjectives.map((wo) => (
                  <button
                    key={wo.id}
                    type="button"
                    onClick={() => handleToggleWeeklyObj(wo.id)}
                    className="w-full text-left flex items-start gap-3 rounded-xl border border-[#E5E7EB] dark:border-slate-800 p-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <span
                      className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 ${
                        wo.completed
                          ? 'bg-[#16A34A] border-[#16A34A] text-white'
                          : 'border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {wo.completed && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <div>
                      <p className="text-xs font-mono font-semibold text-[#4F46E5] dark:text-indigo-400">
                        Week {wo.weekNumber}
                      </p>
                      <p
                        className={`text-sm font-semibold ${
                          wo.completed
                            ? 'line-through text-[#64748B]'
                            : 'text-[#111827] dark:text-white'
                        }`}
                      >
                        {wo.title}
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                        Focus: {wo.focusArea}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Recommended Resources */}
          <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#4F46E5] dark:text-indigo-400" />
              <h3 className="font-display text-base font-bold text-[#111827] dark:text-white">
                Recommended Resources
              </h3>
            </div>
            {activeGoal.resources.length === 0 ? (
              <p className="text-xs text-[#64748B]">
                Regenerate your AI plan to receive curated guides and practice tools.
              </p>
            ) : (
              <div className="space-y-3">
                {activeGoal.resources.map((res) => (
                  <div
                    key={res.id}
                    className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#4F46E5] dark:text-indigo-400">
                        {res.type}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[#64748B]">
                        <Clock className="h-3 w-3" />
                        {res.duration}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-[#111827] dark:text-white">{res.title}</p>
                    <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
                      {res.note}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Edit / Reschedule Task Modal */}
      <AnimatePresence>
        {editingTask && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setEditingTask(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-lg font-bold text-[#111827] dark:text-white">
                  Edit & Reschedule Activity
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingTask(null)}
                  className="p-1 text-[#64748B]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <form onSubmit={handleSaveTaskEdit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Activity Title</label>
                  <input
                    type="text"
                    required
                    value={taskTitleDraft}
                    onChange={(e) => setTaskTitleDraft(e.target.value)}
                    className="w-full rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Scheduled Date</label>
                    <input
                      type="date"
                      value={taskDateDraft}
                      onChange={(e) => setTaskDateDraft(e.target.value)}
                      className="w-full rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Time Slot</label>
                    <select
                      value={taskSlotDraft}
                      onChange={(e) => setTaskSlotDraft(e.target.value as TaskTimeOfDay)}
                      className="w-full rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    >
                      <option value="Morning">Morning</option>
                      <option value="Afternoon">Afternoon</option>
                      <option value="Evening">Evening</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Priority</label>
                    <select
                      value={taskPriorityDraft}
                      onChange={(e) => setTaskPriorityDraft(e.target.value as TaskPriority)}
                      className="w-full rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    >
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Minutes</label>
                    <input
                      type="number"
                      min={5}
                      max={240}
                      value={taskMinutesDraft}
                      onChange={(e) => setTaskMinutesDraft(Number(e.target.value))}
                      className="w-full rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] py-2.5 text-sm font-semibold text-white"
                >
                  Save Changes
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
