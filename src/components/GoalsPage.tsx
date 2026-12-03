import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Archive,
  Check,
  CheckCircle2,
  Compass,
  Edit3,
  Loader2,
  Pause,
  Play,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { apiRequest, computeGoalProgress, formatShortDate } from '../lib/api';
import {
  GOAL_CATEGORIES,
  type Goal,
  type GoalCategory,
  type GoalStatus,
  type WorkspaceData,
} from '../types';

interface GoalsPageProps {
  token: string;
  workspace: WorkspaceData;
  onWorkspaceUpdate: (workspace: WorkspaceData) => void;
  onOpenRoadmap: (goalId: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const GoalsPage: React.FC<GoalsPageProps> = ({
  token,
  workspace,
  onWorkspaceUpdate,
  onOpenRoadmap,
  onNotify,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | GoalStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | GoalCategory>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [detailGoalId, setDetailGoalId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<GoalCategory>('Career');
  const [deadline, setDeadline] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 45);
    return d.toISOString().slice(0, 10);
  });
  const [dailyMinutes, setDailyMinutes] = useState(45);
  const [startingPoint, setStartingPoint] = useState('Early Momentum');
  const [saving, setSaving] = useState(false);
  const [generatingAI, setGeneratingAI] = useState(false);

  const filteredGoals = useMemo(() => {
    return workspace.goals.filter((g) => {
      if (statusFilter !== 'all' && g.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && g.category !== categoryFilter) return false;
      return true;
    });
  }, [workspace.goals, statusFilter, categoryFilter]);

  const detailGoal = useMemo(
    () => workspace.goals.find((g) => g.id === detailGoalId) || null,
    [workspace.goals, detailGoalId]
  );

  const openCreateModal = () => {
    setEditingGoal(null);
    setTitle('');
    setDescription('');
    setCategory('Career');
    const d = new Date();
    d.setDate(d.getDate() + 45);
    setDeadline(d.toISOString().slice(0, 10));
    setDailyMinutes(45);
    setStartingPoint('Early Momentum');
    setModalOpen(true);
  };

  const openEditModal = (goal: Goal) => {
    setEditingGoal(goal);
    setTitle(goal.title);
    setDescription(goal.description);
    setCategory(goal.category);
    setDeadline(goal.deadline);
    setDailyMinutes(goal.dailyMinutes);
    setStartingPoint(goal.startingPoint);
    setModalOpen(true);
  };

  const handleSaveManualOrEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3) {
      onNotify('error', 'Goal title must be at least 3 characters.');
      return;
    }
    setSaving(true);
    try {
      if (editingGoal) {
        const res = await apiRequest<{ workspace: WorkspaceData }>(`/api/goals/${editingGoal.id}`, {
          method: 'PUT',
          token,
          body: {
            title: title.trim(),
            description: description.trim(),
            category,
            deadline,
            dailyMinutes,
          },
        });
        onWorkspaceUpdate(res.workspace);
        onNotify('success', 'Goal updated.');
      } else {
        const res = await apiRequest<{ workspace: WorkspaceData }>('/api/goals', {
          method: 'POST',
          token,
          body: {
            title: title.trim(),
            description: description.trim(),
            category,
            deadline,
            dailyMinutes,
            startingPoint,
          },
        });
        onWorkspaceUpdate(res.workspace);
        onNotify('success', 'Goal created and added to your workspace.');
      }
      setModalOpen(false);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to save goal.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateWithAI = async () => {
    if (title.trim().length < 3) {
      onNotify('error', 'Please enter a goal title first.');
      return;
    }
    setGeneratingAI(true);
    try {
      const res = await apiRequest<{ goal: Goal; workspace: WorkspaceData }>('/api/ai/roadmap', {
        method: 'POST',
        token,
        body: {
          goalTitle: title.trim(),
          description: description.trim(),
          category,
          startingPoint,
          dailyMinutes,
          deadline,
        },
      });
      onWorkspaceUpdate(res.workspace);
      setModalOpen(false);
      onNotify('success', 'Goal and AI roadmap created.');
      onOpenRoadmap(res.goal.id);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'AI roadmap generation failed.');
    } finally {
      setGeneratingAI(false);
    }
  };

  const handleStatusChange = async (goal: Goal, nextStatus: GoalStatus) => {
    try {
      const res = await apiRequest<{ workspace: WorkspaceData }>(`/api/goals/${goal.id}`, {
        method: 'PUT',
        token,
        body: { status: nextStatus },
      });
      onWorkspaceUpdate(res.workspace);
      onNotify('info', `Goal marked as ${nextStatus}.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to update goal status.');
    }
  };

  const handleToggleMilestone = async (goal: Goal, milestoneId: string) => {
    const updatedMilestones = goal.milestones.map((m) =>
      m.id === milestoneId ? { ...m, completed: !m.completed } : m
    );
    try {
      const res = await apiRequest<{ workspace: WorkspaceData }>(`/api/goals/${goal.id}`, {
        method: 'PUT',
        token,
        body: { milestones: updatedMilestones },
      });
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to update milestone.');
    }
  };

  const handleDeleteGoal = async (goalId: string) => {
    try {
      const res = await apiRequest<{ workspace: WorkspaceData }>(`/api/goals/${goalId}`, {
        method: 'DELETE',
        token,
      });
      onWorkspaceUpdate(res.workspace);
      if (detailGoalId === goalId) setDetailGoalId(null);
      setConfirmDeleteId(null);
      onNotify('info', 'Goal removed.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to delete goal.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827] dark:text-white">
            My Goals
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            Organize ambitions, track milestones, and adjust priorities anytime.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] px-4 py-2.5 text-sm font-semibold text-white transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          Create New Goal
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
          {(['all', 'active', 'paused', 'completed', 'archived'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                statusFilter === status
                  ? 'bg-white dark:bg-slate-950 text-[#111827] dark:text-white shadow-xs'
                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="category-filter"
            className="text-xs font-semibold text-[#64748B] dark:text-slate-400 shrink-0"
          >
            Category:
          </label>
          <select
            id="category-filter"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | GoalCategory)}
            className="rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 px-3 py-1.5 text-xs font-medium text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
          >
            <option value="all">All Categories</option>
            {GOAL_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Goals Grid */}
      {filteredGoals.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-900 p-12 text-center space-y-3">
          <p className="text-base font-bold text-[#111827] dark:text-white">
            No goals match this filter
          </p>
          <p className="text-sm text-[#64748B] dark:text-slate-400 max-w-md mx-auto">
            Create a new goal with an AI-generated roadmap or clear your active filters.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] px-4 py-2.5 text-xs font-semibold text-white"
          >
            <Plus className="h-4 w-4" />
            Create Goal
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredGoals.map((goal) => {
            const pct = computeGoalProgress(goal, workspace.tasks);
            const doneMs = goal.milestones.filter((m) => m.completed).length;
            const statusLabel =
              goal.status.charAt(0).toUpperCase() + goal.status.slice(1);
            const statusColor =
              goal.status === 'active'
                ? 'text-[#16A34A]'
                : goal.status === 'paused'
                  ? 'text-amber-600 dark:text-amber-400'
                  : goal.status === 'completed'
                    ? 'text-[#4F46E5] dark:text-indigo-400'
                    : 'text-[#64748B]';

            return (
              <div
                key={goal.id}
                className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between gap-5 hover:border-[#4F46E5]/40 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#64748B] dark:text-slate-400 font-medium">
                      {goal.category} · Due {formatShortDate(goal.deadline)}
                    </span>
                    <span className={`font-semibold ${statusColor}`}>{statusLabel}</span>
                  </div>

                  <h2 className="font-display text-lg font-bold text-[#111827] dark:text-white">
                    {goal.title}
                  </h2>

                  <p className="text-sm text-[#64748B] dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {goal.description}
                  </p>

                  {/* Progress */}
                  <div className="pt-1 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono tabular-nums text-[#64748B] dark:text-slate-400">
                        {doneMs}/{goal.milestones.length} milestones · {goal.dailyMinutes}m/day
                      </span>
                      <span className="font-mono tabular-nums font-bold text-[#4F46E5] dark:text-indigo-400">
                        {pct}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#4F46E5] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="pt-4 border-t border-[#E5E7EB] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenRoadmap(goal.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5]/10 dark:bg-indigo-500/15 px-3 py-1.5 text-xs font-semibold text-[#4F46E5] dark:text-indigo-300 hover:bg-[#4F46E5]/20 transition-colors"
                    >
                      <Compass className="h-3.5 w-3.5" />
                      Roadmap
                    </button>
                    <button
                      type="button"
                      onClick={() => setDetailGoalId(goal.id)}
                      className="rounded-lg border border-[#E5E7EB] dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-[#111827] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    >
                      Details
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(goal)}
                      aria-label={`Edit ${goal.title}`}
                      className="p-2 rounded-lg text-[#64748B] hover:text-[#111827] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>

                    {goal.status === 'active' ? (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(goal, 'paused')}
                        aria-label={`Pause ${goal.title}`}
                        title="Pause goal"
                        className="p-2 rounded-lg text-[#64748B] hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors"
                      >
                        <Pause className="h-4 w-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(goal, 'active')}
                        aria-label={`Activate ${goal.title}`}
                        title="Resume goal"
                        className="p-2 rounded-lg text-[#64748B] hover:text-[#16A34A] hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors"
                      >
                        <Play className="h-4 w-4" />
                      </button>
                    )}

                    {goal.status !== 'archived' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(goal, 'archived')}
                        aria-label={`Archive ${goal.title}`}
                        title="Archive goal"
                        className="p-2 rounded-lg text-[#64748B] hover:text-[#111827] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Archive className="h-4 w-4" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(goal.id)}
                      aria-label={`Delete ${goal.title}`}
                      title="Delete goal"
                      className="p-2 rounded-lg text-[#64748B] hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Goal Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => !saving && !generatingAI && setModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-display text-lg font-bold text-[#111827] dark:text-white">
                  {editingGoal ? 'Edit Goal' : 'Create New Goal'}
                </h2>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-1 text-[#64748B] hover:text-[#111827] dark:hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSaveManualOrEdit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#111827] dark:text-slate-200 mb-1.5">
                    Goal Title
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Build a B2B Design System"
                    className="w-full rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#111827] dark:text-slate-200 mb-1.5">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="What concrete outcome defines success?"
                    className="w-full rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#111827] dark:text-slate-200 mb-1.5">
                      Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as GoalCategory)}
                      className="w-full rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#111827] dark:text-white"
                    >
                      {GOAL_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#111827] dark:text-slate-200 mb-1.5">
                      Target Deadline
                    </label>
                    <input
                      type="date"
                      value={deadline}
                      onChange={(e) => setDeadline(e.target.value)}
                      className="w-full rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm font-mono text-[#111827] dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#111827] dark:text-slate-200 mb-1.5">
                      Daily Time Budget (mins)
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={360}
                      value={dailyMinutes}
                      onChange={(e) => setDailyMinutes(Number(e.target.value))}
                      className="w-full rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm font-mono text-[#111827] dark:text-white"
                    />
                  </div>
                  {!editingGoal && (
                    <div>
                      <label className="block text-xs font-semibold text-[#111827] dark:text-slate-200 mb-1.5">
                        Starting Point
                      </label>
                      <input
                        type="text"
                        value={startingPoint}
                        onChange={(e) => setStartingPoint(e.target.value)}
                        className="w-full rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#111827] dark:text-white"
                      />
                    </div>
                  )}
                </div>

                <div className="pt-3 flex flex-col sm:flex-row gap-3">
                  {!editingGoal && (
                    <button
                      type="button"
                      onClick={handleCreateWithAI}
                      disabled={generatingAI || saving}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-60 py-2.5 px-4 text-sm font-semibold text-white transition-colors"
                    >
                      {generatingAI ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Sparkles className="h-4 w-4" />
                      )}
                      {generatingAI ? 'Generating Roadmap...' : 'Create with AI Roadmap'}
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={saving || generatingAI}
                    className={`inline-flex items-center justify-center gap-2 rounded-xl py-2.5 px-4 text-sm font-semibold transition-colors ${
                      editingGoal
                        ? 'w-full bg-[#4F46E5] hover:bg-[#4338CA] text-white'
                        : 'border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#111827] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                    {editingGoal ? 'Save Changes' : 'Save Manually'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Goal Details Drawer / Modal */}
      <AnimatePresence>
        {detailGoal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setDetailGoalId(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl max-h-[85vh] overflow-y-auto space-y-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                    {detailGoal.category} · {detailGoal.estimatedTimeline}
                  </p>
                  <h2 className="font-display text-xl font-bold text-[#111827] dark:text-white mt-0.5">
                    {detailGoal.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailGoalId(null)}
                  className="p-1 text-[#64748B] hover:text-[#111827] dark:hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <p className="text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
                {detailGoal.description}
              </p>

              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                  Milestones (Click to toggle)
                </h3>
                <div className="space-y-2">
                  {detailGoal.milestones.map((ms) => (
                    <button
                      key={ms.id}
                      type="button"
                      onClick={() => handleToggleMilestone(detailGoal, ms.id)}
                      className="w-full text-left flex items-start gap-3 rounded-xl border border-[#E5E7EB] dark:border-slate-800 p-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <span
                        className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 ${
                          ms.completed
                            ? 'bg-[#16A34A] border-[#16A34A] text-white'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {ms.completed && <Check className="h-3.5 w-3.5" />}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-sm font-semibold ${
                              ms.completed
                                ? 'line-through text-[#64748B]'
                                : 'text-[#111827] dark:text-white'
                            }`}
                          >
                            {ms.title}
                          </span>
                          <span className="text-xs font-mono text-[#64748B] shrink-0">
                            {formatShortDate(ms.dueDate)}
                          </span>
                        </div>
                        <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                          {ms.description}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-[#E5E7EB] dark:border-slate-800 flex items-center justify-between gap-3">
                {detailGoal.status !== 'completed' ? (
                  <button
                    type="button"
                    onClick={() => {
                      handleStatusChange(detailGoal, 'completed');
                      setDetailGoalId(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#16A34A]/40 px-3.5 py-2 text-xs font-semibold text-[#16A34A] hover:bg-[#16A34A]/10 transition-colors"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Mark Goal Achieved
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-[#16A34A]">Goal Achieved</span>
                )}

                <button
                  type="button"
                  onClick={() => {
                    const id = detailGoal.id;
                    setDetailGoalId(null);
                    onOpenRoadmap(id);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4338CA] transition-colors"
                >
                  Open Full Roadmap
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {confirmDeleteId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setConfirmDeleteId(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl space-y-4"
            >
              <h3 className="font-display text-lg font-bold text-[#111827] dark:text-white">
                Delete this goal?
              </h3>
              <p className="text-sm text-[#64748B] dark:text-slate-400">
                This will permanently remove the goal, its milestones, and linked tasks.
              </p>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(null)}
                  className="rounded-lg border border-[#E5E7EB] dark:border-slate-700 px-4 py-2 text-xs font-semibold text-[#111827] dark:text-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteGoal(confirmDeleteId)}
                  className="rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-semibold text-white"
                >
                  Delete Goal
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
