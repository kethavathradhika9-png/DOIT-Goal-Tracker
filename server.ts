import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { Request, Response, NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import type {
  ActivityDay,
  AIInsight,
  Achievement,
  ChatMessage,
  Goal,
  GoalCategory,
  GoalStatus,
  NotificationItem,
  Task,
  TaskPriority,
  TaskStatus,
  TaskTimeOfDay,
  UserProfile,
  WorkspaceData,
} from './src/types';

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.resolve(DATA_DIR, 'doit-store.json');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface StoredUserRecord {
  user: UserProfile;
  passwordHash: string;
  passwordSalt: string;
  goals: Goal[];
  tasks: Task[];
  activityHistory: ActivityDay[];
  chatHistory: ChatMessage[];
  insights: AIInsight[];
  notifications: NotificationItem[];
  unlockedAchievements: Record<string, string>;
}

interface StoreFile {
  users: Record<string, StoredUserRecord>;
  emailIndex: Record<string, string>;
}

interface AuthenticatedRequest extends Request {
  authUserId?: string;
}

const VALID_CATEGORIES = new Set<GoalCategory>([
  'Education',
  'Career',
  'Business',
  'Personal Development',
  'Health and Fitness',
  'Financial Goals',
  'Other',
]);

function ensureStore(): StoreFile {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const empty: StoreFile = { users: {}, emailIndex: {} };
    fs.writeFileSync(STORE_PATH, JSON.stringify(empty, null, 2), 'utf8');
    return empty;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as StoreFile;
    if (!parsed.users || !parsed.emailIndex) {
      return { users: {}, emailIndex: {} };
    }
    return parsed;
  } catch {
    return { users: {}, emailIndex: {} };
  }
}

let store: StoreFile = ensureStore();

function persistStore(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { hash: derived, salt: actualSalt };
}

function verifyPassword(password: string, hash: string, salt: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const hashBuf = Buffer.from(hash, 'hex');
  if (derived.length !== hashBuf.length) return false;
  return crypto.timingSafeEqual(derived, hashBuf);
}

function signToken(userId: string, ttlSeconds: number): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = Buffer.from(JSON.stringify({ sub: userId, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: string;
      exp?: number;
    };
    if (!parsed.sub || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed.sub;
  } catch {
    return null;
  }
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDaysISO(baseISO: string, days: number): string {
  const date = new Date(`${baseISO}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function formatDayLabel(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`);
  return d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
}

function buildEmptyActivityHistory(days = 14): ActivityDay[] {
  const today = todayISO();
  const list: ActivityDay[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = addDaysISO(today, -i);
    list.push({
      date,
      label: formatDayLabel(date),
      completedCount: 0,
      plannedCount: 0,
      minutesFocused: 0,
    });
  }
  return list;
}

function computeGoalProgress(goal: Goal, tasks: Task[]): number {
  const goalTasks = tasks.filter((t) => t.goalId === goal.id);
  const totalMilestones = goal.milestones.length;
  const doneMilestones = goal.milestones.filter((m) => m.completed).length;

  if (goalTasks.length === 0 && totalMilestones === 0) return goal.status === 'completed' ? 100 : 0;
  if (goalTasks.length === 0) return Math.round((doneMilestones / totalMilestones) * 100);
  if (totalMilestones === 0) {
    const doneTasks = goalTasks.filter((t) => t.status === 'completed').length;
    return Math.round((doneTasks / goalTasks.length) * 100);
  }
  const doneTasks = goalTasks.filter((t) => t.status === 'completed').length;
  const taskRatio = doneTasks / goalTasks.length;
  const milestoneRatio = doneMilestones / totalMilestones;
  return Math.round((taskRatio * 0.6 + milestoneRatio * 0.4) * 100);
}

function computeStreak(history: ActivityDay[]): number {
  const sorted = [...history].sort((a, b) => (a.date < b.date ? 1 : -1));
  let streak = 0;
  for (let i = 0; i < sorted.length; i++) {
    if (sorted[i].completedCount > 0) {
      streak++;
    } else if (i === 0) {
      // Allow today to have 0 completed yet if yesterday was active
      continue;
    } else {
      break;
    }
  }
  return streak;
}

function evaluateAchievements(record: StoredUserRecord): Achievement[] {
  const totalCompletedTasks = record.tasks.filter((t) => t.status === 'completed').length;
  const activeOrCompletedHistoryDays = record.activityHistory.filter((d) => d.completedCount > 0).length;
  const streak = computeStreak(record.activityHistory);
  const completedMilestones = record.goals.reduce(
    (sum, g) => sum + g.milestones.filter((m) => m.completed).length,
    0
  );
  const completedGoals = record.goals.filter(
    (g) => g.status === 'completed' || computeGoalProgress(g, record.tasks) === 100
  ).length;
  const totalFocusMinutes = record.activityHistory.reduce((sum, d) => sum + d.minutesFocused, 0);

  const defs: Array<Omit<Achievement, 'unlocked' | 'unlockedAt'>> = [
    {
      id: 'first-step',
      title: 'First Step',
      description: 'Complete your first daily action task inside DOIT.',
      criteria: 'Complete 1 task',
      progressCurrent: Math.min(totalCompletedTasks, 1),
      progressTarget: 1,
      tier: 'Starter',
    },
    {
      id: 'first-goal',
      title: 'First Goal Created',
      description: 'Define a concrete ambition with a target timeline.',
      criteria: 'Create 1 goal',
      progressCurrent: Math.min(record.goals.length, 1),
      progressTarget: 1,
      tier: 'Starter',
    },
    {
      id: 'consistency-starter',
      title: 'Consistency Starter',
      description: 'Maintain daily execution momentum for three consecutive days.',
      criteria: '3-day streak',
      progressCurrent: Math.min(streak, 3),
      progressTarget: 3,
      tier: 'Momentum',
    },
    {
      id: 'seven-day-progress',
      title: 'Seven-Day Progress',
      description: 'Log completed actions across seven separate days.',
      criteria: '7 active days',
      progressCurrent: Math.min(activeOrCompletedHistoryDays, 7),
      progressTarget: 7,
      tier: 'Momentum',
    },
    {
      id: 'milestone-master',
      title: 'Milestone Master',
      description: 'Reach five major roadmap checkpoints across your goals.',
      criteria: '5 milestones completed',
      progressCurrent: Math.min(completedMilestones, 5),
      progressTarget: 5,
      tier: 'Mastery',
    },
    {
      id: 'goal-achiever',
      title: 'Goal Achiever',
      description: 'Bring an entire goal from intention to 100% completion.',
      criteria: 'Complete 1 full goal',
      progressCurrent: Math.min(completedGoals, 1),
      progressTarget: 1,
      tier: 'Mastery',
    },
    {
      id: 'deep-focus',
      title: 'Deep Focus Builder',
      description: 'Accumulate 300 minutes of structured execution time.',
      criteria: '300 focused minutes',
      progressCurrent: Math.min(totalFocusMinutes, 300),
      progressTarget: 300,
      tier: 'Momentum',
    },
    {
      id: 'roadmap-architect',
      title: 'Roadmap Architect',
      description: 'Structure at least three distinct goals with milestones.',
      criteria: '3 structured goals',
      progressCurrent: Math.min(record.goals.length, 3),
      progressTarget: 3,
      tier: 'Starter',
    },
  ];

  const now = new Date().toISOString();
  let changed = false;
  const evaluated = defs.map((def) => {
    const isNowUnlocked = def.progressCurrent >= def.progressTarget;
    if (isNowUnlocked && !record.unlockedAchievements[def.id]) {
      record.unlockedAchievements[def.id] = now;
      changed = true;
    }
    return {
      ...def,
      unlocked: Boolean(record.unlockedAchievements[def.id]) || isNowUnlocked,
      unlockedAt: record.unlockedAchievements[def.id],
    };
  });
  if (changed) {
    persistStore();
  }
  return evaluated;
}

function buildWorkspaceResponse(record: StoredUserRecord): WorkspaceData {
  const today = todayISO();
  const todayTasks = record.tasks.filter((t) => t.scheduledDate === today);
  const tasksCompletedToday = todayTasks.filter((t) => t.status === 'completed').length;
  const tasksCompletedTotal = record.tasks.filter((t) => t.status === 'completed').length;
  const activeGoals = record.goals.filter((g) => g.status === 'active');

  const overallProgressPercent =
    activeGoals.length === 0
      ? 0
      : Math.round(
          activeGoals.reduce((acc, g) => acc + computeGoalProgress(g, record.tasks), 0) /
            activeGoals.length
        );

  const achievements = evaluateAchievements(record);

  return {
    user: record.user,
    goals: record.goals,
    tasks: record.tasks,
    activityHistory: record.activityHistory,
    chatHistory: record.chatHistory,
    insights: record.insights,
    notifications: record.notifications,
    achievements,
    metrics: {
      activeGoalsCount: activeGoals.length,
      tasksCompletedTotal,
      tasksCompletedToday,
      tasksTotalToday: todayTasks.length,
      currentStreakDays: computeStreak(record.activityHistory),
      overallProgressPercent,
    },
  };
}

function createDemoRecord(): StoredUserRecord {
  const id = 'demo-user-alex';
  const email = 'alex@doit.app';
  const today = todayISO();
  const { hash, salt } = hashPassword('DoitDemo2026!');

  const goal1Id = 'goal-system-design';
  const goal2Id = 'goal-half-marathon';
  const goal3Id = 'goal-saas-launch';

  const goals: Goal[] = [
    {
      id: goal1Id,
      title: 'Master Distributed Systems Architecture',
      description:
        'Build practical fluency in consensus algorithms, caching patterns, and event-driven architecture for staff engineering readiness.',
      category: 'Career',
      status: 'active',
      deadline: addDaysISO(today, 45),
      estimatedTimeline: '8 Weeks',
      startingPoint: 'Intermediate backend engineer looking to level up architecture depth',
      dailyMinutes: 60,
      createdAt: addDaysISO(today, -14),
      milestones: [
        {
          id: 'ms-1',
          title: 'Storage & Replication Foundations',
          description: 'Complete write-ahead logging, B-tree indexing, and leader-follower labs.',
          dueDate: addDaysISO(today, -2),
          completed: true,
        },
        {
          id: 'ms-2',
          title: 'Consensus & Partition Tolerance',
          description: 'Implement a simplified Raft leader election prototype.',
          dueDate: addDaysISO(today, 10),
          completed: false,
        },
        {
          id: 'ms-3',
          title: 'Production Resilience Case Studies',
          description: 'Document backpressure, circuit breakers, and rate limiting trade-offs.',
          dueDate: addDaysISO(today, 28),
          completed: false,
        },
      ],
      weeklyObjectives: [
        {
          id: 'wo-1',
          weekNumber: 1,
          title: 'Single-Node Storage Engines',
          focusArea: 'LSM trees vs B+ trees',
          completed: true,
        },
        {
          id: 'wo-2',
          weekNumber: 2,
          title: 'Consistent Hashing & Sharding',
          focusArea: 'Virtual nodes and rebalancing',
          completed: true,
        },
        {
          id: 'wo-3',
          weekNumber: 3,
          title: 'Raft Consensus Mechanics',
          focusArea: 'Leader election and log replication',
          completed: false,
        },
        {
          id: 'wo-4',
          weekNumber: 4,
          title: 'Eventual Consistency & CRDTs',
          focusArea: 'Conflict resolution strategies',
          completed: false,
        },
      ],
      resources: [
        {
          id: 'res-1',
          title: 'Designing Data-Intensive Applications — Ch. 5–9',
          type: 'Reference',
          duration: '45m / chapter',
          note: 'Focus on replication lags and linearizability diagrams.',
        },
        {
          id: 'res-2',
          title: 'MIT 6.824 Raft Lab Specification',
          type: 'Practice',
          duration: '3h total',
          note: 'Use the state transition diagram to validate edge cases.',
        },
        {
          id: 'res-3',
          title: 'Architecture Decision Record Template',
          type: 'Tool',
          duration: '15m setup',
          note: 'Summarize one real-world trade-off every Friday.',
        },
      ],
    },
    {
      id: goal2Id,
      title: 'Run Sub-1:50 Half Marathon',
      description:
        'Follow a structured aerobic base and tempo progression plan without overtraining.',
      category: 'Health and Fitness',
      status: 'active',
      deadline: addDaysISO(today, 60),
      estimatedTimeline: '10 Weeks',
      startingPoint: 'Comfortable running 8km at 5:30/km pace',
      dailyMinutes: 45,
      createdAt: addDaysISO(today, -10),
      milestones: [
        {
          id: 'ms-4',
          title: '12km Aerobic Long Run',
          description: 'Maintain Zone 2 heart rate under 152 bpm for full distance.',
          dueDate: addDaysISO(today, -1),
          completed: true,
        },
        {
          id: 'ms-5',
          title: '16km Tempo Progression',
          description: 'Finish final 4km at target half-marathon race pace.',
          dueDate: addDaysISO(today, 21),
          completed: false,
        },
      ],
      weeklyObjectives: [
        {
          id: 'wo-5',
          weekNumber: 1,
          title: 'Aerobic Base Consistency',
          focusArea: '35km weekly volume',
          completed: true,
        },
        {
          id: 'wo-6',
          weekNumber: 2,
          title: 'Lactate Threshold Intervals',
          focusArea: '4 x 1.5km threshold blocks',
          completed: false,
        },
      ],
      resources: [
        {
          id: 'res-4',
          title: 'Zone 2 Pacing & Cadence Checklist',
          type: 'Guide',
          duration: '10m read',
          note: 'Keep cadence between 172–178 spm on easy runs.',
        },
      ],
    },
    {
      id: goal3Id,
      title: 'Build Emergency Runway & Index Portfolio',
      description:
        'Automate monthly cashflow allocation and reach 6 months of liquid operating runway.',
      category: 'Financial Goals',
      status: 'active',
      deadline: addDaysISO(today, 90),
      estimatedTimeline: '12 Weeks',
      startingPoint: '3.5 months saved, manual transfers',
      dailyMinutes: 20,
      createdAt: addDaysISO(today, -7),
      milestones: [
        {
          id: 'ms-6',
          title: 'Audit Recurring Subscriptions',
          description: 'Reduce fixed monthly overhead by 12%.',
          dueDate: addDaysISO(today, -3),
          completed: true,
        },
        {
          id: 'ms-7',
          title: 'Automate Bi-Weekly Reserve Transfers',
          description: 'Set up standing transfers aligned with payroll dates.',
          dueDate: addDaysISO(today, 14),
          completed: false,
        },
      ],
      weeklyObjectives: [
        {
          id: 'wo-7',
          weekNumber: 1,
          title: 'Cashflow Baseline & Allocation Rules',
          focusArea: 'Zero-based monthly budget',
          completed: true,
        },
      ],
      resources: [
        {
          id: 'res-5',
          title: '50/30/20 Runway Calculator Sheet',
          type: 'Tool',
          duration: '20m review',
          note: 'Rebalance quarterly rather than checking daily.',
        },
      ],
    },
  ];

  const tasks: Task[] = [
    {
      id: 'task-1',
      goalId: goal1Id,
      milestoneId: 'ms-2',
      title: 'Sketch Raft heartbeat & election timeout state machine',
      description: 'Map follower, candidate, and leader transitions on a single reference sheet.',
      estimatedMinutes: 35,
      priority: 'High',
      timeOfDay: 'Morning',
      scheduledDate: today,
      status: 'completed',
      completedAt: new Date().toISOString(),
    },
    {
      id: 'task-2',
      goalId: goal1Id,
      milestoneId: 'ms-2',
      title: 'Implement RequestVote RPC handler with term checks',
      description: 'Write unit tests covering split votes and stale term rejection.',
      estimatedMinutes: 45,
      priority: 'High',
      timeOfDay: 'Morning',
      scheduledDate: today,
      status: 'in_progress',
    },
    {
      id: 'task-3',
      goalId: goal2Id,
      milestoneId: 'ms-5',
      title: 'Complete 8km Zone 2 recovery run',
      description: 'Keep effort conversational and log average cadence.',
      estimatedMinutes: 45,
      priority: 'Medium',
      timeOfDay: 'Afternoon',
      scheduledDate: today,
      status: 'pending',
    },
    {
      id: 'task-4',
      goalId: goal3Id,
      milestoneId: 'ms-7',
      title: 'Review automated treasury transfer schedule',
      description: 'Confirm next payroll split routes 20% directly to reserve account.',
      estimatedMinutes: 15,
      priority: 'Low',
      timeOfDay: 'Evening',
      scheduledDate: today,
      status: 'pending',
    },
    {
      id: 'task-5',
      goalId: goal1Id,
      milestoneId: 'ms-2',
      title: 'Write brief ADR summarizing leader lease trade-offs',
      description: 'Capture clock skew assumptions in 300 words.',
      estimatedMinutes: 25,
      priority: 'Medium',
      timeOfDay: 'Evening',
      scheduledDate: today,
      status: 'pending',
    },
    {
      id: 'task-6',
      goalId: goal2Id,
      milestoneId: 'ms-5',
      title: '10-minute ankle mobility & hip flexor stretch',
      description: 'Post-run recovery protocol to protect knee tracking.',
      estimatedMinutes: 15,
      priority: 'Low',
      timeOfDay: 'Evening',
      scheduledDate: addDaysISO(today, 1),
      status: 'pending',
    },
    {
      id: 'task-7',
      goalId: goal1Id,
      milestoneId: 'ms-1',
      title: 'Benchmark B-tree vs LSM write amplification',
      description: 'Reviewed compaction trade-offs and recorded latency percentiles.',
      estimatedMinutes: 40,
      priority: 'High',
      timeOfDay: 'Morning',
      scheduledDate: addDaysISO(today, -1),
      status: 'completed',
      completedAt: addDaysISO(today, -1),
    },
  ];

  const counts = [2, 3, 1, 4, 3, 2, 4, 3, 5, 2, 4, 3, 4, 1];
  const planned = [3, 3, 2, 4, 4, 3, 4, 4, 5, 3, 4, 4, 4, 5];
  const mins = [55, 75, 30, 110, 85, 50, 105, 80, 130, 60, 95, 75, 100, 35];
  const activityHistory: ActivityDay[] = [];
  for (let i = 13; i >= 0; i--) {
    const idx = 13 - i;
    const date = addDaysISO(today, -i);
    activityHistory.push({
      date,
      label: formatDayLabel(date),
      completedCount: counts[idx],
      plannedCount: planned[idx],
      minutesFocused: mins[idx],
    });
  }

  const insights: AIInsight[] = [
    {
      id: 'ins-1',
      title: 'Protect your morning engineering block',
      recommendation:
        'You complete 84% of High-priority tasks scheduled before noon. Keep RequestVote RPC work in your morning slot before context switching.',
      impact: '+22% weekly roadmap velocity',
      actionLabel: 'Open Today’s Tasks',
      targetPage: 'tasks',
    },
    {
      id: 'ins-2',
      title: 'Raft milestone is 1 checkpoint ahead',
      recommendation:
        'Finishing today’s RPC handler puts Milestone 2 two days ahead of your deadline. Consider locking in a light review on Friday.',
      impact: '2 days buffer gained',
      actionLabel: 'Inspect Roadmap',
      targetPage: 'roadmaps',
    },
    {
      id: 'ins-3',
      title: 'Balance afternoon recovery',
      recommendation:
        'Pairing your 45-minute Zone 2 run after deep coding lowers cognitive fatigue for evening review tasks.',
      impact: '7-day streak sustained',
      actionLabel: 'View Progress Trends',
      targetPage: 'progress',
    },
  ];

  const chatHistory: ChatMessage[] = [
    {
      id: 'chat-1',
      role: 'assistant',
      content:
        'Welcome back, Alex. You are maintaining a strong rhythm on Distributed Systems Architecture and your Half Marathon base. Your highest-leverage move today is finishing the RequestVote RPC handler before your afternoon run. Want to break it down or adjust your schedule?',
      createdAt: new Date(Date.now() - 3600 * 1000).toISOString(),
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: 'notif-1',
      title: 'Milestone 1 Completed',
      detail: 'Storage & Replication Foundations marked complete.',
      timeAgo: '2h ago',
      read: false,
      targetPage: 'roadmaps',
    },
    {
      id: 'notif-2',
      title: 'Daily Focus Ready',
      detail: '4 tasks remaining across your 3 active goals today.',
      timeAgo: '5h ago',
      read: false,
      targetPage: 'tasks',
    },
    {
      id: 'notif-3',
      title: 'Consistency Streak Active',
      detail: 'You have logged completed work every day this week.',
      timeAgo: '1d ago',
      read: true,
      targetPage: 'progress',
    },
  ];

  const user: UserProfile = {
    id,
    name: 'Alex Rivera',
    email,
    avatarUrl: '/src/assets/images/avatar_user_profile_1796313144143.jpg',
    roleTitle: 'Senior Product Engineer',
    startingLevel: 'Intermediate',
    dailyMinutes: 60,
    onboardingCompleted: true,
    theme: 'light',
    notifications: {
      dailyDigest: true,
      streakReminders: true,
      mentorInsights: true,
      milestoneAlerts: true,
    },
    privacy: {
      analyticsEnabled: true,
      mentorContextSharing: true,
    },
    createdAt: addDaysISO(today, -14),
  };

  return {
    user,
    passwordHash: hash,
    passwordSalt: salt,
    goals,
    tasks,
    activityHistory,
    chatHistory,
    insights,
    notifications,
    unlockedAchievements: {
      'first-step': addDaysISO(today, -13),
      'first-goal': addDaysISO(today, -14),
      'consistency-starter': addDaysISO(today, -10),
      'seven-day-progress': addDaysISO(today, -4),
      'roadmap-architect': addDaysISO(today, -7),
    },
  };
}

function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const userId = verifyToken(token);
  if (!userId || !store.users[userId]) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  req.authUserId = userId;
  next();
}

function syncTodayActivity(record: StoredUserRecord): void {
  const today = todayISO();
  const todayTasks = record.tasks.filter((t) => t.scheduledDate === today);
  const completedToday = todayTasks.filter((t) => t.status === 'completed');
  const minsToday = completedToday.reduce((s, t) => s + t.estimatedMinutes, 0);

  let dayEntry = record.activityHistory.find((d) => d.date === today);
  if (!dayEntry) {
    dayEntry = {
      date: today,
      label: formatDayLabel(today),
      completedCount: 0,
      plannedCount: 0,
      minutesFocused: 0,
    };
    record.activityHistory.push(dayEntry);
  }
  dayEntry.completedCount = completedToday.length;
  dayEntry.plannedCount = todayTasks.length;
  dayEntry.minutesFocused = minsToday;
}

function normalizeCategory(input: unknown): GoalCategory {
  if (typeof input === 'string' && VALID_CATEGORIES.has(input as GoalCategory)) {
    return input as GoalCategory;
  }
  return 'Personal Development';
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health route
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Auth: Sign Up
  app.post('/api/auth/signup', (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2 || name.length > 80) {
      res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }
    if (store.emailIndex[email]) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const id = `usr-${crypto.randomUUID()}`;
    const { hash, salt } = hashPassword(password);
    const user: UserProfile = {
      id,
      name,
      email,
      avatarUrl: '/src/assets/images/avatar_user_profile_1796313144143.jpg',
      roleTitle: 'Member',
      startingLevel: 'Getting Started',
      dailyMinutes: 45,
      onboardingCompleted: false,
      theme: 'light',
      notifications: {
        dailyDigest: true,
        streakReminders: true,
        mentorInsights: true,
        milestoneAlerts: true,
      },
      privacy: {
        analyticsEnabled: true,
        mentorContextSharing: true,
      },
      createdAt: todayISO(),
    };

    const record: StoredUserRecord = {
      user,
      passwordHash: hash,
      passwordSalt: salt,
      goals: [],
      tasks: [],
      activityHistory: buildEmptyActivityHistory(14),
      chatHistory: [
        {
          id: `chat-${crypto.randomUUID()}`,
          role: 'assistant',
          content: `Welcome to DOIT, ${name}. Once you define your first goal, I can help you calibrate milestones, adjust workload, and pick your highest-impact daily actions.`,
          createdAt: new Date().toISOString(),
        },
      ],
      insights: [],
      notifications: [
        {
          id: `notif-${crypto.randomUUID()}`,
          title: 'Account Created',
          detail: 'Complete onboarding to generate your first personalized roadmap.',
          timeAgo: 'Just now',
          read: false,
          targetPage: 'overview',
        },
      ],
      unlockedAchievements: {},
    };

    store.users[id] = record;
    store.emailIndex[email] = id;
    persistStore();

    const token = signToken(id, 60 * 60 * 24 * 7);
    res.status(201).json({
      token,
      workspace: buildWorkspaceResponse(record),
    });
  });

  // Auth: Login
  app.post('/api/auth/login', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const rememberMe = Boolean(req.body?.rememberMe);

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const userId = store.emailIndex[email];
    const record = userId ? store.users[userId] : undefined;
    if (!record || !verifyPassword(password, record.passwordHash, record.passwordSalt)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const ttl = rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24;
    const token = signToken(record.user.id, ttl);
    res.json({
      token,
      workspace: buildWorkspaceResponse(record),
    });
  });

  // Auth: Interactive Demo Account
  app.post('/api/auth/demo', (_req, res) => {
    const demoEmail = 'alex@doit.app';
    let userId = store.emailIndex[demoEmail];
    if (!userId || !store.users[userId]) {
      const demoRecord = createDemoRecord();
      store.users[demoRecord.user.id] = demoRecord;
      store.emailIndex[demoEmail] = demoRecord.user.id;
      persistStore();
      userId = demoRecord.user.id;
    }
    const record = store.users[userId];
    const token = signToken(record.user.id, 60 * 60 * 24 * 7);
    res.json({
      token,
      workspace: buildWorkspaceResponse(record),
    });
  });

  // Auth: Forgot password
  app.post('/api/auth/forgot-password', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    res.json({
      ok: true,
      message:
        'If an account exists for that email, password recovery instructions have been dispatched.',
    });
  });

  // Workspace fetch
  app.get('/api/workspace', requireAuth, (req: AuthenticatedRequest, res) => {
    const record = store.users[req.authUserId!];
    res.json({ workspace: buildWorkspaceResponse(record) });
  });

  // Onboarding completion (manual or after AI generation)
  app.post('/api/onboarding/complete', requireAuth, (req: AuthenticatedRequest, res) => {
    const record = store.users[req.authUserId!];
    const startingLevel =
      typeof req.body?.startingLevel === 'string' ? req.body.startingLevel.trim() : 'Beginner';
    const dailyMinutes = Number(req.body?.dailyMinutes) || 45;
    record.user.startingLevel = startingLevel;
    record.user.dailyMinutes = Math.max(10, Math.min(480, dailyMinutes));
    record.user.onboardingCompleted = true;
    persistStore();
    res.json({ workspace: buildWorkspaceResponse(record) });
  });

  // AI Roadmap Generation (Onboarding or Goal Creation / Regeneration)
  app.post('/api/ai/roadmap', requireAuth, async (req: AuthenticatedRequest, res) => {
    const record = store.users[req.authUserId!];
    const goalTitle = typeof req.body?.goalTitle === 'string' ? req.body.goalTitle.trim() : '';
    const description =
      typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const category = normalizeCategory(req.body?.category);
    const startingPoint =
      typeof req.body?.startingPoint === 'string' ? req.body.startingPoint.trim() : 'Starting fresh';
    const dailyMinutes = Math.max(15, Math.min(360, Number(req.body?.dailyMinutes) || 45));
    const deadline =
      typeof req.body?.deadline === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.deadline)
        ? req.body.deadline
        : addDaysISO(todayISO(), 45);
    const existingGoalId =
      typeof req.body?.goalId === 'string' ? req.body.goalId.trim() : undefined;

    if (goalTitle.length < 3) {
      res.status(400).json({ error: 'Please describe your goal (at least 3 characters).' });
      return;
    }

    const ai = getGenAIClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Gemini AI is not configured in Settings > Secrets yet. You can add your goal manually below.',
      });
      return;
    }

    try {
      const today = todayISO();
      const prompt = `Design a structured, realistic execution roadmap for this goal.
Goal: ${goalTitle}
Category: ${category}
Additional Context: ${description || 'None provided'}
Starting Level / Current State: ${startingPoint}
Daily Time Budget: ${dailyMinutes} minutes per day
Target Deadline: ${deadline} (Today is ${today})

Create:
- A clear, concise 1-sentence goal description
- An estimated timeline label (e.g. "6 Weeks")
- 3 to 4 sequential milestones with realistic due dates between ${today} and ${deadline}
- 4 weekly objectives covering the first month
- 5 concrete daily tasks scheduled starting today (${today}) and the next 2 days, sized to fit within ${dailyMinutes} minutes/day, with Morning/Afternoon/Evening slots and High/Medium/Low priority
- 3 specific, practical recommended resources (guides, exercises, tools) without inventing fake URLs.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'You are DOIT, an elite execution strategist. Output practical, concrete, non-generic milestones and tasks tailored to the user’s exact daily time budget and starting level.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              refinedDescription: { type: Type.STRING },
              estimatedTimeline: { type: Type.STRING },
              milestones: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    daysFromToday: { type: Type.INTEGER },
                  },
                  required: ['title', 'description', 'daysFromToday'],
                },
              },
              weeklyObjectives: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    weekNumber: { type: Type.INTEGER },
                    title: { type: Type.STRING },
                    focusArea: { type: Type.STRING },
                  },
                  required: ['weekNumber', 'title', 'focusArea'],
                },
              },
              tasks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    estimatedMinutes: { type: Type.INTEGER },
                    priority: { type: Type.STRING },
                    timeOfDay: { type: Type.STRING },
                    dayOffset: { type: Type.INTEGER },
                  },
                  required: [
                    'title',
                    'description',
                    'estimatedMinutes',
                    'priority',
                    'timeOfDay',
                    'dayOffset',
                  ],
                },
              },
              resources: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    type: { type: Type.STRING },
                    duration: { type: Type.STRING },
                    note: { type: Type.STRING },
                  },
                  required: ['title', 'type', 'duration', 'note'],
                },
              },
            },
            required: [
              'refinedDescription',
              'estimatedTimeline',
              'milestones',
              'weeklyObjectives',
              'tasks',
              'resources',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text || '{}').trim()) as {
        refinedDescription?: string;
        estimatedTimeline?: string;
        milestones?: Array<{ title: string; description: string; daysFromToday: number }>;
        weeklyObjectives?: Array<{ weekNumber: number; title: string; focusArea: string }>;
        tasks?: Array<{
          title: string;
          description: string;
          estimatedMinutes: number;
          priority: string;
          timeOfDay: string;
          dayOffset: number;
        }>;
        resources?: Array<{ title: string; type: string; duration: string; note: string }>;
      };

      const goalId = existingGoalId || `goal-${crypto.randomUUID()}`;
      const existingGoal = existingGoalId
        ? record.goals.find((g) => g.id === existingGoalId)
        : undefined;

      const milestones = (parsed.milestones || []).slice(0, 5).map((m, i) => ({
        id: `ms-${crypto.randomUUID()}`,
        title: m.title,
        description: m.description,
        dueDate: addDaysISO(today, Math.max(3, Math.min(180, Number(m.daysFromToday) || (i + 1) * 10))),
        completed: false,
      }));

      const weeklyObjectives = (parsed.weeklyObjectives || []).slice(0, 6).map((w, i) => ({
        id: `wo-${crypto.randomUUID()}`,
        weekNumber: Number(w.weekNumber) || i + 1,
        title: w.title,
        focusArea: w.focusArea,
        completed: false,
      }));

      const validResTypes = new Set(['Guide', 'Practice', 'Reference', 'Tool']);
      const resources = (parsed.resources || []).slice(0, 4).map((r) => ({
        id: `res-${crypto.randomUUID()}`,
        title: r.title,
        type: (validResTypes.has(r.type) ? r.type : 'Guide') as
          | 'Guide'
          | 'Practice'
          | 'Reference'
          | 'Tool',
        duration: r.duration,
        note: r.note,
      }));

      const newGoal: Goal = {
        id: goalId,
        title: goalTitle,
        description: parsed.refinedDescription || description || goalTitle,
        category,
        status: existingGoal?.status || 'active',
        deadline,
        estimatedTimeline: parsed.estimatedTimeline || '6 Weeks',
        startingPoint,
        dailyMinutes,
        milestones,
        weeklyObjectives,
        resources,
        createdAt: existingGoal?.createdAt || today,
      };

      if (existingGoal) {
        record.goals = record.goals.map((g) => (g.id === existingGoalId ? newGoal : g));
        // Replace uncompleted tasks for regenerated goal
        record.tasks = record.tasks.filter(
          (t) => !(t.goalId === existingGoalId && t.status !== 'completed')
        );
      } else {
        record.goals.unshift(newGoal);
      }

      const validPriorities = new Set<TaskPriority>(['High', 'Medium', 'Low']);
      const validSlots = new Set<TaskTimeOfDay>(['Morning', 'Afternoon', 'Evening']);

      const generatedTasks: Task[] = (parsed.tasks || []).slice(0, 7).map((t, idx) => ({
        id: `task-${crypto.randomUUID()}`,
        goalId,
        milestoneId: milestones[0]?.id,
        title: t.title,
        description: t.description,
        estimatedMinutes: Math.max(10, Math.min(180, Number(t.estimatedMinutes) || 25)),
        priority: validPriorities.has(t.priority as TaskPriority)
          ? (t.priority as TaskPriority)
          : 'Medium',
        timeOfDay: validSlots.has(t.timeOfDay as TaskTimeOfDay)
          ? (t.timeOfDay as TaskTimeOfDay)
          : idx < 2
            ? 'Morning'
            : idx < 4
              ? 'Afternoon'
              : 'Evening',
        scheduledDate: addDaysISO(today, Math.max(0, Math.min(7, Number(t.dayOffset) || 0))),
        status: 'pending',
      }));

      record.tasks = [...generatedTasks, ...record.tasks];
      record.user.onboardingCompleted = true;
      record.user.startingLevel = startingPoint;
      record.user.dailyMinutes = dailyMinutes;
      syncTodayActivity(record);

      record.notifications.unshift({
        id: `notif-${crypto.randomUUID()}`,
        title: existingGoal ? 'Roadmap Regenerated' : 'AI Roadmap Ready',
        detail: `${newGoal.title} structured into ${milestones.length} milestones and ${generatedTasks.length} daily actions.`,
        timeAgo: 'Just now',
        read: false,
        targetPage: 'roadmaps',
      });

      persistStore();
      res.json({
        goal: newGoal,
        workspace: buildWorkspaceResponse(record),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate AI roadmap.';
      res.status(502).json({ error: `AI roadmap generation error: ${message}` });
    }
  });

  // AI Mentor Chat
  app.post('/api/ai/mentor', requireAuth, async (req: AuthenticatedRequest, res) => {
    const record = store.users[req.authUserId!];
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!message || message.length > 2000) {
      res.status(400).json({ error: 'Please enter a message between 1 and 2000 characters.' });
      return;
    }

    const ai = getGenAIClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Gemini AI is unavailable because no API key is configured in Settings > Secrets.',
      });
      return;
    }

    const userMsg: ChatMessage = {
      id: `chat-${crypto.randomUUID()}`,
      role: 'user',
      content: message,
      createdAt: new Date().toISOString(),
    };
    record.chatHistory.push(userMsg);

    const today = todayISO();
    const activeGoalsSummary = record.goals
      .filter((g) => g.status === 'active')
      .map((g) => {
        const pct = computeGoalProgress(g, record.tasks);
        const nextMs = g.milestones.find((m) => !m.completed)?.title || 'All milestones done';
        return `- ${g.title} (${g.category}, ${pct}% complete, deadline ${g.deadline}, next milestone: ${nextMs}, ${g.dailyMinutes}m/day)`;
      })
      .join('\n');

    const todayTasksSummary = record.tasks
      .filter((t) => t.scheduledDate === today)
      .map((t) => `- [${t.status}] ${t.title} (${t.priority}, ${t.estimatedMinutes}m, ${t.timeOfDay})`)
      .join('\n');

    const contextSummary = record.user.privacy.mentorContextSharing
      ? `User Name: ${record.user.name}
Daily Capacity: ${record.user.dailyMinutes} mins/day
Current Consistency Streak: ${computeStreak(record.activityHistory)} days
Active Goals:
${activeGoalsSummary || 'No active goals yet.'}

Today's Tasks (${today}):
${todayTasksSummary || 'No tasks scheduled for today yet.'}`
      : `User Name: ${record.user.name}. (User disabled detailed goal sharing in Privacy Settings; offer general execution coaching.)`;

    try {
      const recentTurns = record.chatHistory
        .slice(-8, -1)
        .map((m) => `${m.role === 'user' ? 'User' : 'Mentor'}: ${m.content}`)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `${recentTurns ? `Recent conversation:\n${recentTurns}\n\n` : ''}User: ${message}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction: `You are the DOIT AI Mentor — an intelligent, calm, practical execution coach (inspired by the clarity of Linear and thoughtful discipline of a senior coach).
Give grounded, concrete, encouraging, and concise advice tied directly to the user's real goals, tasks, and streak below. Use short paragraphs or crisp bullet points (no cheesy hype or emojis). Keep responses under 180 words unless asked for deeper detail.

Current User Context:
${contextSummary}`,
        },
      });

      const replyText =
        response.text?.trim() ||
        'I analyzed your current schedule—focus on completing your highest-priority morning task first to preserve momentum.';

      const assistantMsg: ChatMessage = {
        id: `chat-${crypto.randomUUID()}`,
        role: 'assistant',
        content: replyText,
        createdAt: new Date().toISOString(),
      };
      record.chatHistory.push(assistantMsg);
      persistStore();

      res.json({
        reply: assistantMsg,
        chatHistory: record.chatHistory,
      });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'AI Mentor request failed.';
      res.status(502).json({ error: `AI Mentor error: ${errMsg}` });
    }
  });

  // AI Insights Refresh
  app.post('/api/ai/insights', requireAuth, async (req: AuthenticatedRequest, res) => {
    const record = store.users[req.authUserId!];
    const ai = getGenAIClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI is unavailable because no API key is configured in Settings > Secrets.',
      });
      return;
    }

    const today = todayISO();
    const summary = {
      activeGoals: record.goals
        .filter((g) => g.status === 'active')
        .map((g) => ({
          title: g.title,
          category: g.category,
          progress: computeGoalProgress(g, record.tasks),
          deadline: g.deadline,
        })),
      pendingToday: record.tasks
        .filter((t) => t.scheduledDate === today && t.status !== 'completed')
        .map((t) => ({ title: t.title, priority: t.priority, slot: t.timeOfDay })),
      completedToday: record.tasks.filter(
        (t) => t.scheduledDate === today && t.status === 'completed'
      ).length,
      streakDays: computeStreak(record.activityHistory),
    };

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Analyze this user's productivity snapshot and generate 3 specific, actionable insights:\n${JSON.stringify(summary)}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'Generate 3 crisp, actionable DOIT dashboard insights based strictly on the provided user data. Valid targetPage values are: tasks, roadmaps, progress, goals, mentor.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                recommendation: { type: Type.STRING },
                impact: { type: Type.STRING },
                actionLabel: { type: Type.STRING },
                targetPage: { type: Type.STRING },
              },
              required: ['title', 'recommendation', 'impact', 'actionLabel', 'targetPage'],
            },
          },
        },
      });

      const validPages = new Set(['tasks', 'roadmaps', 'progress', 'goals', 'mentor']);
      const parsed = JSON.parse((response.text || '[]').trim()) as Array<{
        title: string;
        recommendation: string;
        impact: string;
        actionLabel: string;
        targetPage: string;
      }>;

      record.insights = parsed.slice(0, 3).map((item) => ({
        id: `ins-${crypto.randomUUID()}`,
        title: item.title,
        recommendation: item.recommendation,
        impact: item.impact,
        actionLabel: item.actionLabel,
        targetPage: (validPages.has(item.targetPage) ? item.targetPage : 'tasks') as AIInsight['targetPage'],
      }));
      persistStore();

      res.json({ insights: record.insights });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Failed to refresh insights.';
      res.status(502).json({ error: `AI insights error: ${errMsg}` });
    }
  });

  // Goals CRUD
  app.post('/api/goals', requireAuth, (req: AuthenticatedRequest, res) => {
    const record = store.users[req.authUserId!];
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const description =
      typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const category = normalizeCategory(req.body?.category);
    const deadline =
      typeof req.body?.deadline === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.deadline)
        ? req.body.deadline
        : addDaysISO(todayISO(), 30);
    const dailyMinutes = Math.max(10, Math.min(360, Number(req.body?.dailyMinutes) || 45));
    const startingPoint =
      typeof req.body?.startingPoint === 'string' ? req.body.startingPoint.trim() : 'Starting fresh';

    if (title.length < 3) {
      res.status(400).json({ error: 'Goal title must be at least 3 characters.' });
      return;
    }

    const goalId = `goal-${crypto.randomUUID()}`;
    const today = todayISO();
    const milestonesInput = Array.isArray(req.body?.milestones) ? req.body.milestones : [];

    const milestones =
      milestonesInput.length > 0
        ? milestonesInput
            .filter((m: unknown) => typeof (m as { title?: string })?.title === 'string')
            .map((m: { title: string; description?: string; dueDate?: string }, idx: number) => ({
              id: `ms-${crypto.randomUUID()}`,
              title: m.title.trim(),
              description: (m.description || '').trim(),
              dueDate: m.dueDate || addDaysISO(today, (idx + 1) * 10),
              completed: false,
            }))
        : [
            {
              id: `ms-${crypto.randomUUID()}`,
              title: 'Foundation & Initial Setup',
              description: 'Establish baseline workflow and initial resources.',
              dueDate: addDaysISO(today, 10),
              completed: false,
            },
            {
              id: `ms-${crypto.randomUUID()}`,
              title: 'Core Execution Sprint',
              description: 'Complete primary deliverables toward your target outcome.',
              dueDate: addDaysISO(today, 20),
              completed: false,
            },
          ];

    const newGoal: Goal = {
      id: goalId,
      title,
      description: description || `Structured execution plan for ${title}.`,
      category,
      status: 'active',
      deadline,
      estimatedTimeline: '4 Weeks',
      startingPoint,
      dailyMinutes,
      milestones,
      weeklyObjectives: [
        {
          id: `wo-${crypto.randomUUID()}`,
          weekNumber: 1,
          title: 'Initial Momentum & Baseline',
          focusArea: title,
          completed: false,
        },
      ],
      resources: [],
      createdAt: today,
    };

    record.goals.unshift(newGoal);
    record.user.onboardingCompleted = true;

    // Seed one starter task so today's execution is immediately actionable
    const starterTask: Task = {
      id: `task-${crypto.randomUUID()}`,
      goalId,
      milestoneId: milestones[0]?.id,
      title: `First action for ${title}`,
      description: 'Spend 25 focused minutes setting up your first milestone step.',
      estimatedMinutes: Math.min(dailyMinutes, 30),
      priority: 'High',
      timeOfDay: 'Morning',
      scheduledDate: today,
      status: 'pending',
    };
    record.tasks.unshift(starterTask);
    syncTodayActivity(record);
    persistStore();

    res.status(201).json({ goal: newGoal, workspace: buildWorkspaceResponse(record) });
  });

  app.put('/api/goals/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const record = store.users[req.authUserId!];
    const goal = record.goals.find((g) => g.id === req.params.id);
    if (!goal) {
      res.status(404).json({ error: 'Goal not found.' });
      return;
    }

    if (typeof req.body?.title === 'string' && req.body.title.trim().length >= 3) {
      goal.title = req.body.title.trim();
    }
    if (typeof req.body?.description === 'string') {
      goal.description = req.body.description.trim();
    }
    if (req.body?.category) {
      goal.category = normalizeCategory(req.body.category);
    }
    if (typeof req.body?.deadline === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.deadline)) {
      goal.deadline = req.body.deadline;
    }
    if (typeof req.body?.dailyMinutes === 'number') {
      goal.dailyMinutes = Math.max(10, Math.min(360, req.body.dailyMinutes));
    }
    if (
      typeof req.body?.status === 'string' &&
      ['active', 'paused', 'archived', 'completed'].includes(req.body.status)
    ) {
      goal.status = req.body.status as GoalStatus;
    }
    if (Array.isArray(req.body?.milestones)) {
      goal.milestones = req.body.milestones;
    }
    if (Array.isArray(req.body?.weeklyObjectives)) {
      goal.weeklyObjectives = req.body.weeklyObjectives;
    }

    persistStore();
    res.json({ goal, workspace: buildWorkspaceResponse(record) });
  });

  app.delete('/api/goals/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const record = store.users[req.authUserId!];
    const exists = record.goals.some((g) => g.id === req.params.id);
    if (!exists) {
      res.status(404).json({ error: 'Goal not found.' });
      return;
    }
    record.goals = record.goals.filter((g) => g.id !== req.params.id);
    record.tasks = record.tasks.filter((t) => t.goalId !== req.params.id);
    syncTodayActivity(record);
    persistStore();
    res.json({ workspace: buildWorkspaceResponse(record) });
  });

  // Tasks CRUD
  app.post('/api/tasks', requireAuth, (req: AuthenticatedRequest, res) => {
    const record = store.users[req.authUserId!];
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const goalId = typeof req.body?.goalId === 'string' ? req.body.goalId : record.goals[0]?.id;

    if (title.length < 2) {
      res.status(400).json({ error: 'Task title must be at least 2 characters.' });
      return;
    }
    if (!goalId || !record.goals.some((g) => g.id === goalId)) {
      res.status(400).json({ error: 'Please select a valid goal for this task.' });
      return;
    }

    const validPriorities = new Set<TaskPriority>(['High', 'Medium', 'Low']);
    const validSlots = new Set<TaskTimeOfDay>(['Morning', 'Afternoon', 'Evening']);

    const newTask: Task = {
      id: `task-${crypto.randomUUID()}`,
      goalId,
      milestoneId: typeof req.body?.milestoneId === 'string' ? req.body.milestoneId : undefined,
      title,
      description: typeof req.body?.description === 'string' ? req.body.description.trim() : '',
      estimatedMinutes: Math.max(5, Math.min(240, Number(req.body?.estimatedMinutes) || 25)),
      priority: validPriorities.has(req.body?.priority) ? req.body.priority : 'Medium',
      timeOfDay: validSlots.has(req.body?.timeOfDay) ? req.body.timeOfDay : 'Morning',
      scheduledDate:
        typeof req.body?.scheduledDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.scheduledDate)
          ? req.body.scheduledDate
          : todayISO(),
      status: 'pending',
    };

    record.tasks.unshift(newTask);
    syncTodayActivity(record);
    persistStore();
    res.status(201).json({ task: newTask, workspace: buildWorkspaceResponse(record) });
  });

  app.put('/api/tasks/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const record = store.users[req.authUserId!];
    const task = record.tasks.find((t) => t.id === req.params.id);
    if (!task) {
      res.status(404).json({ error: 'Task not found.' });
      return;
    }

    if (typeof req.body?.title === 'string' && req.body.title.trim().length >= 2) {
      task.title = req.body.title.trim();
    }
    if (typeof req.body?.description === 'string') {
      task.description = req.body.description.trim();
    }
    if (typeof req.body?.estimatedMinutes === 'number') {
      task.estimatedMinutes = Math.max(5, Math.min(240, req.body.estimatedMinutes));
    }
    if (['High', 'Medium', 'Low'].includes(req.body?.priority)) {
      task.priority = req.body.priority as TaskPriority;
    }
    if (['Morning', 'Afternoon', 'Evening'].includes(req.body?.timeOfDay)) {
      task.timeOfDay = req.body.timeOfDay as TaskTimeOfDay;
    }
    if (
      typeof req.body?.scheduledDate === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(req.body.scheduledDate)
    ) {
      task.scheduledDate = req.body.scheduledDate;
    }
    if (['pending', 'in_progress', 'completed'].includes(req.body?.status)) {
      task.status = req.body.status as TaskStatus;
      task.completedAt = task.status === 'completed' ? new Date().toISOString() : undefined;
    }

    syncTodayActivity(record);
    persistStore();
    res.json({ task, workspace: buildWorkspaceResponse(record) });
  });

  app.delete('/api/tasks/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const record = store.users[req.authUserId!];
    const exists = record.tasks.some((t) => t.id === req.params.id);
    if (!exists) {
      res.status(404).json({ error: 'Task not found.' });
      return;
    }
    record.tasks = record.tasks.filter((t) => t.id !== req.params.id);
    syncTodayActivity(record);
    persistStore();
    res.json({ workspace: buildWorkspaceResponse(record) });
  });

  // Notifications
  app.post('/api/notifications/read-all', requireAuth, (req: AuthenticatedRequest, res) => {
    const record = store.users[req.authUserId!];
    record.notifications = record.notifications.map((n) => ({ ...n, read: true }));
    persistStore();
    res.json({ workspace: buildWorkspaceResponse(record) });
  });

  // Clear mentor chat history
  app.delete('/api/ai/mentor/history', requireAuth, (req: AuthenticatedRequest, res) => {
    const record = store.users[req.authUserId!];
    record.chatHistory = [
      {
        id: `chat-${crypto.randomUUID()}`,
        role: 'assistant',
        content: `Fresh thread started, ${record.user.name}. What part of your roadmap or daily execution would you like to calibrate?`,
        createdAt: new Date().toISOString(),
      },
    ];
    persistStore();
    res.json({ chatHistory: record.chatHistory });
  });

  // User Settings & Profile
  app.put('/api/user/profile', requireAuth, (req: AuthenticatedRequest, res) => {
    const record = store.users[req.authUserId!];
    if (typeof req.body?.name === 'string' && req.body.name.trim().length >= 2) {
      record.user.name = req.body.name.trim();
    }
    if (typeof req.body?.roleTitle === 'string') {
      record.user.roleTitle = req.body.roleTitle.trim().slice(0, 60);
    }
    if (typeof req.body?.dailyMinutes === 'number') {
      record.user.dailyMinutes = Math.max(10, Math.min(360, req.body.dailyMinutes));
    }
    if (['light', 'dark', 'system'].includes(req.body?.theme)) {
      record.user.theme = req.body.theme;
    }
    if (req.body?.notifications && typeof req.body.notifications === 'object') {
      record.user.notifications = {
        dailyDigest: Boolean(req.body.notifications.dailyDigest),
        streakReminders: Boolean(req.body.notifications.streakReminders),
        mentorInsights: Boolean(req.body.notifications.mentorInsights),
        milestoneAlerts: Boolean(req.body.notifications.milestoneAlerts),
      };
    }
    if (req.body?.privacy && typeof req.body.privacy === 'object') {
      record.user.privacy = {
        analyticsEnabled: Boolean(req.body.privacy.analyticsEnabled),
        mentorContextSharing: Boolean(req.body.privacy.mentorContextSharing),
      };
    }
    persistStore();
    res.json({ workspace: buildWorkspaceResponse(record) });
  });

  app.put('/api/user/password', requireAuth, (req: AuthenticatedRequest, res) => {
    const record = store.users[req.authUserId!];
    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (record.user.id !== 'demo-user-alex') {
      if (!verifyPassword(currentPassword, record.passwordHash, record.passwordSalt)) {
        res.status(400).json({ error: 'Current password is incorrect.' });
        return;
      }
    }
    if (newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters long.' });
      return;
    }

    const { hash, salt } = hashPassword(newPassword);
    record.passwordHash = hash;
    record.passwordSalt = salt;
    persistStore();
    res.json({ ok: true, message: 'Password updated successfully.' });
  });

  app.delete('/api/user/account', requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.authUserId!;
    const record = store.users[userId];
    delete store.emailIndex[record.user.email];
    delete store.users[userId];
    persistStore();
    res.json({ ok: true });
  });

  // Vite Dev Middleware or Static Production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DOIT server running on http://localhost:${PORT}`);
  });
}

startServer();
