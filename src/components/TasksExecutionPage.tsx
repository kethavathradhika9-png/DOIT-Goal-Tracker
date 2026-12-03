import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  CalendarClock,
  Check,
  Clock,
  Plus,
  Trash2,
} from 'lucide-react';
import { apiRequest, formatShortDate, todayISO } from '../lib/api';
import type { Task, TaskPriority, TaskTimeOfDay, WorkspaceData } from '../types';

interface TasksExecutionPageProps {
  token: string;
  workspace: WorkspaceData;
  onWorkspaceUpdate: (workspace: WorkspaceData) => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const TasksExecutionPage: React.FC<TasksExecutionPageProps> = ({
  token,
  workspace,
  onWorkspaceUpdate,
  onNotify,
}) => {
  const today = todayISO();
  const [newTitle, setNewTitle] = useState('');
  const [newGoalId, setNewGoalId] = useState(workspace.goals[0]?.id || '');
  const [newSlot, setNewSlot] = useState<TaskTimeOfDay>('Morning');
  const [newPriority, setNewPriority] = useState<TaskPriority>('High');
  const [newMinutes, setNewMinutes] = useState(30);
  const [creating, setCreating] = useState(false);

  const todaysTasks = useMemo(
    () => workspace.tasks.filter((t) => t.scheduledDate === today),
    [workspace.tasks, today]
  );

  const priorityTasks = todaysTasks.filter(
    (t) => t.priority === 'High' && t.status !== 'completed'
  );
  const morningTasks = todaysTasks.filter(
    (t) => t.timeOfDay === 'Morning' && t.status !== 'completed'
  );
  const afternoonTasks = todaysTasks.filter(
    (t) => t.timeOfDay === 'Afternoon' && t.status !== 'completed'
  );
  const eveningTasks = todaysTasks.filter(
    (t) => t.timeOfDay === 'Evening' && t.status !== 'completed'
  );
  const completedTasks = workspace.tasks.filter((t) => t.status === 'completed');
  const upcomingPendingTasks = workspace.tasks.filter(
    (t) => t.scheduledDate !== today && t.status !== 'completed'
  );

  const todayPct =
    todaysTasks.length === 0
      ? 0
      : Math.round(
          (todaysTasks.filter((t) => t.status === 'completed').length / todaysTasks.length) *
            100
        );

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newTitle.trim().length < 2) return;
    const goalId = newGoalId || workspace.goals[0]?.id;
    if (!goalId) {
      onNotify('error', 'Create at least one goal first.');
      return;
    }
    setCreating(true);
    try {
      const res = await apiRequest<{ workspace: WorkspaceData }>('/api/tasks', {
        method: 'POST',
        token,
        body: {
          title: newTitle.trim(),
          goalId,
          timeOfDay: newSlot,
          priority: newPriority,
          estimatedMinutes: newMinutes,
          scheduledDate: today,
        },
      });
      onWorkspaceUpdate(res.workspace);
      setNewTitle('');
      onNotify('success', 'Task scheduled for today.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to create task.');
    } finally {
      setCreating(false);
    }
  };

  const handleToggle = async (task: Task) => {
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

  const handleReschedule = async (task: Task, daysOffset: number, slot?: TaskTimeOfDay) => {
    const base = new Date();
    base.setDate(base.getDate() + daysOffset);
    const nextDate = base.toISOString().slice(0, 10);
    try {
      const res = await apiRequest<{ workspace: WorkspaceData }>(`/api/tasks/${task.id}`, {
        method: 'PUT',
        token,
        body: {
          scheduledDate: nextDate,
          timeOfDay: slot || task.timeOfDay,
        },
      });
      onWorkspaceUpdate(res.workspace);
      onNotify('info', `Rescheduled to ${formatShortDate(nextDate)}.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to reschedule.');
    }
  };

  const handleDelete = async (taskId: string) => {
    try {
      const res = await apiRequest<{ workspace: WorkspaceData }>(`/api/tasks/${taskId}`, {
        method: 'DELETE',
        token,
      });
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to delete task.');
    }
  };

  const renderTaskRow = (task: Task, showDate = false) => {
    const done = task.status === 'completed';
    const goal = workspace.goals.find((g) => g.id === task.goalId);

    return (
      <motion.div
        layout
        key={task.id}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
      >
        <div className="flex items-start gap-3.5 min-w-0">
          <button
            type="button"
            onClick={() => handleToggle(task)}
            aria-label={`Toggle ${task.title}`}
            className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
              done
                ? 'bg-[#16A34A] border-[#16A34A] text-white'
                : 'border-slate-300 dark:border-slate-600 hover:border-[#4F46E5]'
            }`}
          >
            {done && <Check className="h-3.5 w-3.5" />}
          </button>

          <div className="min-w-0">
            <p
              className={`text-sm font-semibold ${
                done
                  ? 'line-through text-[#64748B] dark:text-slate-500'
                  : 'text-[#111827] dark:text-white'
              }`}
            >
              {task.title}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#64748B] dark:text-slate-400">
              {goal && <span className="truncate max-w-[180px]">{goal.title}</span>}
              {goal && <span aria-hidden="true">·</span>}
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
              {showDate && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{formatShortDate(task.scheduledDate)}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 pl-8 sm:pl-0">
          {!done && (
            <select
              aria-label={`Reschedule ${task.title}`}
              value=""
              onChange={(e) => {
                const val = e.target.value;
                if (val === 'today-morning') handleReschedule(task, 0, 'Morning');
                if (val === 'today-afternoon') handleReschedule(task, 0, 'Afternoon');
                if (val === 'today-evening') handleReschedule(task, 0, 'Evening');
                if (val === 'tomorrow') handleReschedule(task, 1);
                if (val === 'next-week') handleReschedule(task, 7);
              }}
              className="rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs text-[#64748B] dark:text-slate-300"
            >
              <option value="" disabled>
                Reschedule...
              </option>
              <option value="today-morning">Today · Morning</option>
              <option value="today-afternoon">Today · Afternoon</option>
              <option value="today-evening">Today · Evening</option>
              <option value="tomorrow">Move to Tomorrow</option>
              <option value="next-week">Defer +7 Days</option>
            </select>
          )}
          <button
            type="button"
            onClick={() => handleDelete(task.id)}
            aria-label={`Delete ${task.title}`}
            className="p-1.5 rounded-lg text-[#64748B] hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </motion.div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header + Daily Progress Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827] dark:text-white">
            Daily Execution
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            Focused time blocks for {formatShortDate(today)}.
          </p>
        </div>

        <div className="w-full md:w-72 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-[#64748B] dark:text-slate-400">Today’s Completion</span>
            <span className="font-mono tabular-nums text-[#4F46E5] dark:text-indigo-400">
              {todayPct}%
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#16A34A] transition-all duration-300"
              style={{ width: `${todayPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Quick Add Execution Task */}
      <form
        onSubmit={handleCreateTask}
        className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 grid grid-cols-1 md:grid-cols-12 gap-3"
      >
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Add a focused action for today..."
          className="md:col-span-4 rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 px-3.5 py-2 text-sm text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
        />
        <select
          value={newGoalId || workspace.goals[0]?.id || ''}
          onChange={(e) => setNewGoalId(e.target.value)}
          aria-label="Linked goal"
          className="md:col-span-3 rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 px-3 py-2 text-xs font-medium"
        >
          {workspace.goals.length === 0 ? (
            <option value="">No goals yet</option>
          ) : (
            workspace.goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))
          )}
        </select>
        <select
          value={newSlot}
          onChange={(e) => setNewSlot(e.target.value as TaskTimeOfDay)}
          aria-label="Time of day"
          className="md:col-span-2 rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 px-3 py-2 text-xs font-medium"
        >
          <option value="Morning">Morning</option>
          <option value="Afternoon">Afternoon</option>
          <option value="Evening">Evening</option>
        </select>
        <select
          value={newPriority}
          onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
          aria-label="Priority"
          className="md:col-span-1 rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 px-2.5 py-2 text-xs font-medium"
        >
          <option value="High">High</option>
          <option value="Medium">Med</option>
          <option value="Low">Low</option>
        </select>
        <div className="md:col-span-2 flex gap-2">
          <input
            type="number"
            min={5}
            max={240}
            value={newMinutes}
            onChange={(e) => setNewMinutes(Number(e.target.value))}
            aria-label="Estimated minutes"
            className="w-16 rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 px-2.5 py-2 text-xs font-mono"
          />
          <button
            type="submit"
            disabled={creating}
            className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] px-3 py-2 text-xs font-semibold text-white whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </div>
      </form>

      {/* Today's Priorities Highlight */}
      {priorityTasks.length > 0 && (
        <section className="rounded-2xl border border-[#4F46E5]/30 bg-[#4F46E5]/[0.04] dark:bg-indigo-500/10 overflow-hidden">
          <div className="px-5 py-3 border-b border-[#4F46E5]/20 flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-[#111827] dark:text-white">
              Today’s Priorities (High Impact)
            </h2>
            <span className="text-xs font-mono tabular-nums text-[#4F46E5] dark:text-indigo-300">
              {priorityTasks.length} priority items
            </span>
          </div>
          <div className="divide-y divide-[#4F46E5]/15">
            {priorityTasks.map((t) => renderTaskRow(t))}
          </div>
        </section>
      )}

      {/* Time-of-Day Execution Blocks */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {[
          { label: 'Morning Tasks', items: morningTasks },
          { label: 'Afternoon Tasks', items: afternoonTasks },
          { label: 'Evening Tasks', items: eveningTasks },
        ].map((block) => (
          <section
            key={block.label}
            className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col"
          >
            <div className="px-5 py-3.5 border-b border-[#E5E7EB] dark:border-slate-800 flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-[#111827] dark:text-white">
                {block.label}
              </h2>
              <span className="text-xs font-mono tabular-nums text-[#64748B]">
                {block.items.length}
              </span>
            </div>
            {block.items.length === 0 ? (
              <p className="p-5 text-xs text-[#64748B] dark:text-slate-400">
                No remaining tasks in this block.
              </p>
            ) : (
              <div className="divide-y divide-[#E5E7EB] dark:divide-slate-800">
                {block.items.map((t) => renderTaskRow(t))}
              </div>
            )}
          </section>
        ))}
      </div>

      {/* Pending Upcoming + Completed Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E5E7EB] dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-[#64748B]" />
              <h2 className="font-display text-sm font-bold text-[#111827] dark:text-white">
                Pending Upcoming Tasks
              </h2>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#64748B]">
              {upcomingPendingTasks.length}
            </span>
          </div>
          {upcomingPendingTasks.length === 0 ? (
            <p className="p-5 text-xs text-[#64748B]">No deferred or upcoming tasks.</p>
          ) : (
            <div className="divide-y divide-[#E5E7EB] dark:divide-slate-800">
              {upcomingPendingTasks.map((t) => renderTaskRow(t, true))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E5E7EB] dark:border-slate-800 flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-[#111827] dark:text-white">
              Completed Tasks
            </h2>
            <span className="text-xs font-mono tabular-nums text-[#16A34A] font-semibold">
              {completedTasks.length} finished
            </span>
          </div>
          {completedTasks.length === 0 ? (
            <p className="p-5 text-xs text-[#64748B]">
              Completed actions will appear here as you progress.
            </p>
          ) : (
            <div className="divide-y divide-[#E5E7EB] dark:divide-slate-800">
              {completedTasks.map((t) => renderTaskRow(t, true))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
