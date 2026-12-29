import { auth } from './firebase';
import { DEMO_SESSION_TOKEN, handleDemoApiRequest, startLocalDemo } from './demoStore';
import {
  clearMentorHistoryFS,
  completeOnboardingFS,
  createGoalFS,
  createTaskFS,
  deleteAccountFS,
  deleteGoalFS,
  deleteTaskFS,
  loadFeedbackSummaryFS,
  loadWorkspace,
  markAllNotificationsReadFS,
  saveAIRoadmapToFS,
  saveInsightsFS,
  saveMentorTurnFS,
  submitFeedbackFS,
  updateGoalFS,
  updateTaskFS,
  updateUserProfileFS,
} from './firestoreStore';
import type { Goal, Task } from '../types';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function serverJsonFetch<T>(
  path: string,
  body: unknown,
  idToken: string
): Promise<T> {
  const res = await fetch(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(body ?? {}),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new ApiError(data.error || 'Request failed. Please try again.', res.status);
  }
  return data;
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string | null;
  } = {}
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const bodyObj =
    options.body && typeof options.body === 'object'
      ? (options.body as Record<string, unknown>)
      : undefined;

  // Interactive isolated Demo Sandbox (never mutates shared server state or Firestore)
  if (path === '/api/auth/demo' && method === 'POST') {
    return startLocalDemo() as T;
  }
  if (options.token === DEMO_SESSION_TOKEN) {
    return handleDemoApiRequest<T>(path, method, bodyObj);
  }

  // Public feedback / waitlist submissions write directly to Firestore
  if (path === '/api/feedback' && method === 'POST') {
    return (await submitFeedbackFS(bodyObj || {})) as T;
  }

  // All remaining routes require an active Firebase Auth session
  const user = auth.currentUser;
  if (!user) {
    throw new ApiError('Please sign in with Google to continue.', 401);
  }

  // Firestore-backed workspace operations
  if (path === '/api/workspace' && method === 'GET') {
    return { workspace: await loadWorkspace(user) } as T;
  }
  if (path === '/api/onboarding/complete' && method === 'POST') {
    return {
      workspace: await completeOnboardingFS(
        String(bodyObj?.startingLevel || 'Beginner'),
        Number(bodyObj?.dailyMinutes) || 45
      ),
    } as T;
  }
  if (path === '/api/goals' && method === 'POST') {
    return (await createGoalFS(bodyObj || {})) as T;
  }
  if (path.startsWith('/api/goals/') && method === 'PUT') {
    return (await updateGoalFS(path.slice('/api/goals/'.length), bodyObj || {})) as T;
  }
  if (path.startsWith('/api/goals/') && method === 'DELETE') {
    return (await deleteGoalFS(path.slice('/api/goals/'.length))) as T;
  }
  if (path === '/api/tasks' && method === 'POST') {
    return (await createTaskFS(bodyObj || {})) as T;
  }
  if (path.startsWith('/api/tasks/') && method === 'PUT') {
    return (await updateTaskFS(path.slice('/api/tasks/'.length), bodyObj || {})) as T;
  }
  if (path.startsWith('/api/tasks/') && method === 'DELETE') {
    return (await deleteTaskFS(path.slice('/api/tasks/'.length))) as T;
  }
  if (path === '/api/notifications/read-all' && method === 'POST') {
    return (await markAllNotificationsReadFS()) as T;
  }
  if (path === '/api/ai/mentor/history' && method === 'DELETE') {
    return (await clearMentorHistoryFS()) as T;
  }
  if (path === '/api/user/profile' && method === 'PUT') {
    return (await updateUserProfileFS(bodyObj || {})) as T;
  }
  if (path === '/api/user/password' && method === 'PUT') {
    throw new ApiError('Your account uses Google Sign-In. Manage your password in Google Account settings.', 400);
  }
  if (path === '/api/user/account' && method === 'DELETE') {
    return (await deleteAccountFS()) as T;
  }
  if (path === '/api/feedback/summary' && method === 'GET') {
    return (await loadFeedbackSummaryFS()) as T;
  }

  // Server-side Gemini AI routes (verified via Firebase ID token, then persisted to Firestore)
  const idToken = await user.getIdToken();

  if (path === '/api/ai/roadmap' && method === 'POST') {
    const aiRes = await serverJsonFetch<{
      roadmap: Parameters<typeof saveAIRoadmapToFS>[1];
    }>('/api/ai/roadmap', bodyObj || {}, idToken);
    return (await saveAIRoadmapToFS(bodyObj || {}, aiRes.roadmap)) as T;
  }

  if (path === '/api/ai/mentor' && method === 'POST') {
    const message = String(bodyObj?.message || '').trim();
    if (!message || message.length > 2000) {
      throw new ApiError('Please enter a message between 1 and 2000 characters.', 400);
    }
    const ws = await loadWorkspace(user);
    const context = ws.user.privacy.mentorContextSharing
      ? {
          userName: ws.user.name,
          dailyMinutes: ws.user.dailyMinutes,
          streakDays: ws.metrics.currentStreakDays,
          activeGoals: ws.goals
            .filter((g) => g.status === 'active')
            .slice(0, 10)
            .map((g) => ({
              title: g.title,
              category: g.category,
              progress: computeGoalProgress(g, ws.tasks),
              deadline: g.deadline,
              nextMilestone: g.milestones.find((m) => !m.completed)?.title || 'All milestones done',
              dailyMinutes: g.dailyMinutes,
            })),
          todayTasks: ws.tasks
            .filter((t) => t.scheduledDate === todayISO())
            .slice(0, 15)
            .map((t) => ({
              title: t.title,
              status: t.status,
              priority: t.priority,
              minutes: t.estimatedMinutes,
              slot: t.timeOfDay,
            })),
          recentTurns: ws.chatHistory.slice(-6).map((m) => ({
            role: m.role,
            content: m.content.slice(0, 400),
          })),
        }
      : {
          userName: ws.user.name,
          contextSharingDisabled: true,
          recentTurns: ws.chatHistory.slice(-4).map((m) => ({
            role: m.role,
            content: m.content.slice(0, 300),
          })),
        };

    const aiRes = await serverJsonFetch<{ replyText: string }>(
      '/api/ai/mentor',
      { message, context },
      idToken
    );
    return (await saveMentorTurnFS(message, aiRes.replyText)) as T;
  }

  if (path === '/api/ai/insights' && method === 'POST') {
    const ws = await loadWorkspace(user);
    const today = todayISO();
    const summary = {
      activeGoals: ws.goals
        .filter((g) => g.status === 'active')
        .slice(0, 10)
        .map((g) => ({
          title: g.title,
          category: g.category,
          progress: computeGoalProgress(g, ws.tasks),
          deadline: g.deadline,
        })),
      pendingToday: ws.tasks
        .filter((t) => t.scheduledDate === today && t.status !== 'completed')
        .slice(0, 15)
        .map((t) => ({ title: t.title, priority: t.priority, slot: t.timeOfDay })),
      completedToday: ws.tasks.filter(
        (t) => t.scheduledDate === today && t.status === 'completed'
      ).length,
      streakDays: ws.metrics.currentStreakDays,
    };

    const aiRes = await serverJsonFetch<{
      insights: Parameters<typeof saveInsightsFS>[0];
    }>('/api/ai/insights', { summary }, idToken);
    return (await saveInsightsFS(aiRes.insights)) as T;
  }

  throw new ApiError('Unsupported operation.', 400);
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
