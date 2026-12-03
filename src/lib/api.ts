import type { Goal, Task } from '../types';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string | null;
  } = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const res = await fetch(path, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new ApiError(data.error || 'Request failed. Please try again.', res.status);
  }
  return data;
}

export function computeGoalProgress(goal: Goal, tasks: Task[]): number {
  const goalTasks = tasks.filter((t) => t.goalId === goal.id);
  const totalMilestones = goal.milestones.length;
  const doneMilestones = goal.milestones.filter((m) => m.completed).length;

  if (goalTasks.length === 0 && totalMilestones === 0) {
    return goal.status === 'completed' ? 100 : 0;
  }
  if (goalTasks.length === 0) {
    return Math.round((doneMilestones / totalMilestones) * 100);
  }
  if (totalMilestones === 0) {
    const doneTasks = goalTasks.filter((t) => t.status === 'completed').length;
    return Math.round((doneTasks / goalTasks.length) * 100);
  }
  const doneTasks = goalTasks.filter((t) => t.status === 'completed').length;
  const taskRatio = doneTasks / goalTasks.length;
  const milestoneRatio = doneMilestones / totalMilestones;
  return Math.round((taskRatio * 0.6 + milestoneRatio * 0.4) * 100);
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate) return '';
  const d = new Date(`${isoDate}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function getGreeting(name: string): string {
  const hour = new Date().getHours();
  const first = name.trim().split(/\s+/)[0] || 'there';
  if (hour < 12) return `Good morning, ${first}!`;
  if (hour < 18) return `Good afternoon, ${first}!`;
  return `Good evening, ${first}!`;
}
