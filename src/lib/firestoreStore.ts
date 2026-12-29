import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { deleteUser, type User } from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { computeWorkspaceMetrics } from './demoStore';
import type {
  ActivityDay,
  AIInsight,
  AppPage,
  ChatMessage,
  FeedbackCategory,
  Goal,
  GoalCategory,
  GoalStatus,
  Milestone,
  NotificationItem,
  ResourceItem,
  Task,
  TaskPriority,
  TaskStatus,
  TaskTimeOfDay,
  ThemePreference,
  UserProfile,
  WeeklyObjective,
  WorkspaceData,
} from '../types';

const VALID_CATEGORIES = new Set<GoalCategory>([
  'Education',
  'Career',
  'Business',
  'Personal Development',
  'Health and Fitness',
  'Financial Goals',
  'Other',
]);
const VALID_STATUSES = new Set<GoalStatus>(['active', 'paused', 'archived', 'completed']);
const VALID_PRIORITIES = new Set<TaskPriority>(['High', 'Medium', 'Low']);
const VALID_SLOTS = new Set<TaskTimeOfDay>(['Morning', 'Afternoon', 'Evening']);
const VALID_TASK_STATUSES = new Set<TaskStatus>(['pending', 'in_progress', 'completed']);
const VALID_PAGES = new Set<AppPage>([
  'overview',
  'goals',
  'roadmaps',
  'tasks',
  'mentor',
  'progress',
  'achievements',
  'launch',
  'settings',
]);
const VALID_FEEDBACK_CATS = new Set<FeedbackCategory>([
  'General',
  'Feature Request',
  'Bug Report',
  'Waitlist',
]);
const ADMIN_EMAIL = 'kethavathradhika9@gmail.com';

function todayDateStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDays(baseIso: string, days: number): string {
  const d = new Date(`${baseIso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function formatDayLabel(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`);
  return d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
}

function makeId(prefix: string): string {
  const raw =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${raw}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
}

function clampInt(val: unknown, fallback: number, min: number, max: number): number {
  const n = Math.round(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function safeDateStr(val: unknown, fallback: string): string {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val) ? val : fallback;
}

function safeCategory(val: unknown): GoalCategory {
  return typeof val === 'string' && VALID_CATEGORIES.has(val as GoalCategory)
    ? (val as GoalCategory)
    : 'Personal Development';
}

function safePage(val: unknown, fallback: AppPage = 'tasks'): AppPage {
  return typeof val === 'string' && VALID_PAGES.has(val as AppPage) ? (val as AppPage) : fallback;
}

function sanitizeMilestones(input: unknown, fallbackDate: string): Milestone[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object'))
    .slice(0, 20)
    .map((m, idx) => ({
      id: typeof m.id === 'string' && m.id.trim() ? m.id.trim().slice(0, 120) : makeId('ms'),
      title: String(m.title || `Milestone ${idx + 1}`).trim().slice(0, 160),
      description: String(m.description || '').trim().slice(0, 600),
      dueDate: safeDateStr(m.dueDate, addDays(fallbackDate, (idx + 1) * 10)),
      completed: Boolean(m.completed),
    }));
}

function sanitizeWeeklyObjectives(input: unknown): WeeklyObjective[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter((w): w is Record<string, unknown> => Boolean(w && typeof w === 'object'))
    .slice(0, 20)
    .map((w, idx) => ({
      id: typeof w.id === 'string' && w.id.trim() ? w.id.trim().slice(0, 120) : makeId('wo'),
      weekNumber: clampInt(w.weekNumber, idx + 1, 1, 52),
      title: String(w.title || `Week ${idx + 1}`).trim().slice(0, 160),
      focusArea: String(w.focusArea || 'Execution').trim().slice(0, 120),
      completed: Boolean(w.completed),
    }));
}

function sanitizeResources(input: unknown): ResourceItem[] {
  if (!Array.isArray(input)) return [];
  const validTypes = new Set(['Guide', 'Practice', 'Reference', 'Tool']);
  return input
    .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
    .slice(0, 20)
    .map((r) => ({
      id: typeof r.id === 'string' && r.id.trim() ? r.id.trim().slice(0, 120) : makeId('res'),
      title: String(r.title || 'Resource').trim().slice(0, 160),
      type: (validTypes.has(String(r.type)) ? String(r.type) : 'Guide') as ResourceItem['type'],
      duration: String(r.duration || '20 min').trim().slice(0, 40),
      note: String(r.note || '').trim().slice(0, 300),
    }));
}

function requireUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Please sign in with Google to continue.');
  }
  return uid;
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }

  if (snap.exists()) {
    const d = snap.data();
    return {
      id: uid,
      name: String(d.name || user.displayName || 'ORVETHA Member'),
      email: String(d.email || user.email || ''),
      avatarUrl: String(
        d.avatarUrl || user.photoURL || '/src/assets/images/avatar_user_profile_1796313144143.jpg'
      ),
      roleTitle: String(d.roleTitle || 'Member'),
      startingLevel: String(d.startingLevel || 'Getting Started'),
      dailyMinutes: clampInt(d.dailyMinutes, 45, 10, 480),
      onboardingCompleted: Boolean(d.onboardingCompleted),
      theme: (['light', 'dark', 'system'].includes(String(d.theme))
        ? d.theme
        : 'light') as ThemePreference,
      notifications: {
        dailyDigest: Boolean(d.notifications?.dailyDigest ?? true),
        streakReminders: Boolean(d.notifications?.streakReminders ?? true),
        mentorInsights: Boolean(d.notifications?.mentorInsights ?? true),
        milestoneAlerts: Boolean(d.notifications?.milestoneAlerts ?? true),
      },
      privacy: {
        analyticsEnabled: Boolean(d.privacy?.analyticsEnabled ?? true),
        mentorContextSharing: Boolean(d.privacy?.mentorContextSharing ?? true),
      },
      createdAt: String(d.createdDate || todayDateStr()),
    };
  }

  const today = todayDateStr();
  const displayName = (user.displayName || user.email?.split('@')[0] || 'ORVETHA Member')
    .trim()
    .slice(0, 80);
  const email = (user.email || '').trim().slice(0, 160);
  const avatarUrl = (
    user.photoURL || '/src/assets/images/avatar_user_profile_1796313144143.jpg'
  ).slice(0, 500);

  const profileDoc = {
    ownerId: uid,
    name: displayName,
    email,
    avatarUrl,
    roleTitle: 'Member',
    startingLevel: 'Getting Started',
    dailyMinutes: 45,
    onboardingCompleted: false,
    theme: 'light' as ThemePreference,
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
    createdDate: today,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(ref, profileDoc);

    const welcomeChatId = makeId('chat');
    batch.set(doc(db, 'users', uid, 'chatMessages', welcomeChatId), {
      ownerId: uid,
      role: 'assistant',
      content: `Welcome to ORVETHA AI, ${displayName}. Once you define your first goal, I can help you calibrate milestones, adjust workload, and pick your highest-impact daily actions.`,
      createdAtIso: new Date().toISOString(),
      createdAt: serverTimestamp(),
    });

    const welcomeNotifId = makeId('notif');
    batch.set(doc(db, 'users', uid, 'notifications', welcomeNotifId), {
      ownerId: uid,
      title: 'Cloud Workspace Ready',
      detail: 'Complete onboarding to generate your first personalized AI roadmap saved safely in Firestore.',
      timeAgo: 'Just now',
      read: false,
      targetPage: 'overview',
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }

  return {
    id: uid,
    name: displayName,
    email,
    avatarUrl,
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
    createdAt: today,
  };
}

export async function loadWorkspace(user?: User | null): Promise<WorkspaceData> {
  const activeUser = user ?? auth.currentUser;
  if (!activeUser) {
    throw new Error('Please sign in with Google to load your workspace.');
  }
  const uid = activeUser.uid;
  const profile = await ensureUserProfile(activeUser);

  const safeList = async (colName: string, maxDocs: number) => {
    const path = `users/${uid}/${colName}`;
    try {
      const q = query(
        collection(db, 'users', uid, colName),
        where('ownerId', '==', uid),
        limit(maxDocs)
      );
      return await getDocs(q);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  };

  const [goalsSnap, tasksSnap, daysSnap, chatSnap, insightsSnap, notifsSnap, achSnap] =
    await Promise.all([
      safeList('goals', 100),
      safeList('tasks', 300),
      safeList('activityDays', 60),
      safeList('chatMessages', 100),
      safeList('insights', 20),
      safeList('notifications', 50),
      safeList('achievements', 30),
    ]);

  const goals: Goal[] = goalsSnap.docs
    .map((d) => {
      const x = d.data();
      return {
        id: d.id,
        title: String(x.title || ''),
        description: String(x.description || ''),
        category: safeCategory(x.category),
        status: (VALID_STATUSES.has(x.status) ? x.status : 'active') as GoalStatus,
        deadline: String(x.deadline || todayDateStr()),
        estimatedTimeline: String(x.estimatedTimeline || '4 Weeks'),
        startingPoint: String(x.startingPoint || ''),
        dailyMinutes: clampInt(x.dailyMinutes, 45, 10, 360),
        milestones: Array.isArray(x.milestones) ? (x.milestones as Milestone[]) : [],
        weeklyObjectives: Array.isArray(x.weeklyObjectives)
          ? (x.weeklyObjectives as WeeklyObjective[])
          : [],
        resources: Array.isArray(x.resources) ? (x.resources as ResourceItem[]) : [],
        createdAt: String(x.createdDate || todayDateStr()),
      };
    })
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  const tasks: Task[] = tasksSnap.docs
    .map((d) => {
      const x = d.data();
      return {
        id: d.id,
        goalId: String(x.goalId || ''),
        milestoneId: typeof x.milestoneId === 'string' ? x.milestoneId : undefined,
        title: String(x.title || ''),
        description: String(x.description || ''),
        estimatedMinutes: clampInt(x.estimatedMinutes, 25, 5, 240),
        priority: (VALID_PRIORITIES.has(x.priority) ? x.priority : 'Medium') as TaskPriority,
        timeOfDay: (VALID_SLOTS.has(x.timeOfDay) ? x.timeOfDay : 'Morning') as TaskTimeOfDay,
        scheduledDate: String(x.scheduledDate || todayDateStr()),
        status: (VALID_TASK_STATUSES.has(x.status) ? x.status : 'pending') as TaskStatus,
        completedAt: typeof x.completedAt === 'string' ? x.completedAt : undefined,
      };
    })
    .sort((a, b) => (a.scheduledDate > b.scheduledDate ? 1 : -1));

  const activityMap = new Map<string, ActivityDay>();
  daysSnap.docs.forEach((d) => {
    const x = d.data();
    activityMap.set(String(x.date || d.id), {
      date: String(x.date || d.id),
      label: String(x.label || formatDayLabel(String(x.date || d.id))),
      completedCount: clampInt(x.completedCount, 0, 0, 500),
      plannedCount: clampInt(x.plannedCount, 0, 0, 500),
      minutesFocused: clampInt(x.minutesFocused, 0, 0, 10000),
    });
  });

  const today = todayDateStr();
  const activityHistory: ActivityDay[] = [];
  for (let i = 13; i >= 0; i--) {
    const date = addDays(today, -i);
    activityHistory.push(
      activityMap.get(date) || {
        date,
        label: formatDayLabel(date),
        completedCount: 0,
        plannedCount: 0,
        minutesFocused: 0,
      }
    );
  }

  const chatHistory: ChatMessage[] = chatSnap.docs
    .map((d) => {
      const x = d.data();
      return {
        id: d.id,
        role: (x.role === 'user' ? 'user' : 'assistant') as ChatMessage['role'],
        content: String(x.content || ''),
        createdAt: String(x.createdAtIso || new Date().toISOString()),
      };
    })
    .sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));

  const insights: AIInsight[] = insightsSnap.docs.map((d) => {
    const x = d.data();
    return {
      id: d.id,
      title: String(x.title || ''),
      recommendation: String(x.recommendation || ''),
      impact: String(x.impact || 'Medium impact'),
      actionLabel: String(x.actionLabel || 'Review'),
      targetPage: safePage(x.targetPage, 'tasks'),
    };
  });

  const notifications: NotificationItem[] = notifsSnap.docs.map((d) => {
    const x = d.data();
    return {
      id: d.id,
      title: String(x.title || ''),
      detail: String(x.detail || ''),
      timeAgo: String(x.timeAgo || 'Recently'),
      read: Boolean(x.read),
      targetPage: x.targetPage ? safePage(x.targetPage, 'overview') : undefined,
    };
  });

  const unlockedMap: Record<string, string> = {};
  achSnap.docs.forEach((d) => {
    const x = d.data();
    unlockedMap[d.id] = String(x.unlockedDate || today);
  });

  const { metrics, achievements } = computeWorkspaceMetrics(
    goals,
    tasks,
    activityHistory,
    unlockedMap
  );

  // Persist newly unlocked achievement dates once so they stay fixed across refreshes
  const newlyUnlocked = achievements.filter((a) => a.unlocked && !unlockedMap[a.id]);
  if (newlyUnlocked.length > 0) {
    try {
      const achBatch = writeBatch(db);
      newlyUnlocked.forEach((a) => {
        achBatch.set(doc(db, 'users', uid, 'achievements', a.id), {
          ownerId: uid,
          unlockedDate: today,
          createdAt: serverTimestamp(),
        });
      });
      await achBatch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}/achievements`);
    }
  }

  return {
    user: profile,
    goals,
    tasks,
    activityHistory,
    chatHistory,
    insights,
    notifications,
    achievements,
    metrics,
  };
}

async function syncActivityForDate(uid: string, dateStr: string): Promise<void> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return;
  const q = query(
    collection(db, 'users', uid, 'tasks'),
    where('ownerId', '==', uid),
    where('scheduledDate', '==', dateStr),
    limit(200)
  );
  let snap;
  try {
    snap = await getDocs(q);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}/tasks`);
  }

  let completedCount = 0;
  let minutesFocused = 0;
  snap.docs.forEach((d) => {
    const data = d.data();
    if (data.status === 'completed') {
      completedCount++;
      minutesFocused += clampInt(data.estimatedMinutes, 0, 0, 240);
    }
  });

  const dayPath = `users/${uid}/activityDays/${dateStr}`;
  try {
    await setDoc(doc(db, 'users', uid, 'activityDays', dateStr), {
      ownerId: uid,
      date: dateStr,
      label: formatDayLabel(dateStr),
      completedCount: Math.min(500, completedCount),
      plannedCount: Math.min(500, snap.docs.length),
      minutesFocused: Math.min(10000, minutesFocused),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, dayPath);
  }
}

async function syncActivityDates(uid: string, dates: Array<string | undefined>): Promise<void> {
  const uniqueDates = Array.from(
    new Set(dates.filter((d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)))
  );
  await Promise.all(uniqueDates.map((d) => syncActivityForDate(uid, d)));
}

export async function completeOnboardingFS(
  startingLevel: string,
  dailyMinutes: number
): Promise<WorkspaceData> {
  const uid = requireUid();
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      startingLevel: startingLevel.trim().slice(0, 80) || 'Beginner',
      dailyMinutes: clampInt(dailyMinutes, 45, 10, 480),
      onboardingCompleted: true,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
  return loadWorkspace();
}

export async function createGoalFS(input: Record<string, unknown>): Promise<{
  goal: Goal;
  workspace: WorkspaceData;
}> {
  const uid = requireUid();
  const title = String(input.title || '').trim().slice(0, 160);
  if (title.length < 3) throw new Error('Goal title must be at least 3 characters.');

  const today = todayDateStr();
  const goalId = makeId('goal');
  const description = String(input.description || `Structured execution plan for ${title}.`)
    .trim()
    .slice(0, 1000);
  const category = safeCategory(input.category);
  const deadline = safeDateStr(input.deadline, addDays(today, 30));
  const dailyMinutes = clampInt(input.dailyMinutes, 45, 10, 360);
  const startingPoint = String(input.startingPoint || 'Starting fresh').trim().slice(0, 200);

  const parsedMs = sanitizeMilestones(input.milestones, today);
  const milestones: Milestone[] =
    parsedMs.length > 0
      ? parsedMs
      : [
          {
            id: makeId('ms'),
            title: 'Foundation & Initial Setup',
            description: 'Establish baseline workflow and initial resources.',
            dueDate: addDays(today, 10),
            completed: false,
          },
          {
            id: makeId('ms'),
            title: 'Core Execution Sprint',
            description: 'Complete primary deliverables toward your target outcome.',
            dueDate: addDays(today, 20),
            completed: false,
          },
        ];

  const weeklyObjectives: WeeklyObjective[] = [
    {
      id: makeId('wo'),
      weekNumber: 1,
      title: 'Initial Momentum & Baseline',
      focusArea: title.slice(0, 120),
      completed: false,
    },
  ];

  const taskId = makeId('task');
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', uid, 'goals', goalId), {
      ownerId: uid,
      title,
      description,
      category,
      status: 'active',
      deadline,
      estimatedTimeline: '4 Weeks',
      startingPoint,
      dailyMinutes,
      milestones,
      weeklyObjectives,
      resources: [],
      createdDate: today,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', uid, 'tasks', taskId), {
      ownerId: uid,
      goalId,
      milestoneId: milestones[0].id,
      title: `First action for ${title}`.slice(0, 200),
      description: 'Spend 25 focused minutes setting up your first milestone step.',
      estimatedMinutes: Math.min(dailyMinutes, 30),
      priority: 'High',
      timeOfDay: 'Morning',
      scheduledDate: today,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', uid), {
      startingLevel: startingPoint.slice(0, 80),
      dailyMinutes,
      onboardingCompleted: true,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}/goals/${goalId}`);
  }

  await syncActivityDates(uid, [today]);
  const workspace = await loadWorkspace();
  const goal = workspace.goals.find((g) => g.id === goalId)!;
  return { goal, workspace };
}

export async function updateGoalFS(
  goalId: string,
  patch: Record<string, unknown>
): Promise<{ goal: Goal; workspace: WorkspaceData }> {
  const uid = requireUid();
  const ref = doc(db, 'users', uid, 'goals', goalId);
  const today = todayDateStr();

  const updateData: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (typeof patch.title === 'string' && patch.title.trim().length >= 3) {
    updateData.title = patch.title.trim().slice(0, 160);
  }
  if (typeof patch.description === 'string') {
    updateData.description = patch.description.trim().slice(0, 1000);
  }
  if (patch.category !== undefined) {
    updateData.category = safeCategory(patch.category);
  }
  if (typeof patch.deadline === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(patch.deadline)) {
    updateData.deadline = patch.deadline;
  }
  if (typeof patch.dailyMinutes === 'number') {
    updateData.dailyMinutes = clampInt(patch.dailyMinutes, 45, 10, 360);
  }
  if (typeof patch.status === 'string' && VALID_STATUSES.has(patch.status as GoalStatus)) {
    updateData.status = patch.status;
  }
  if (Array.isArray(patch.milestones)) {
    updateData.milestones = sanitizeMilestones(patch.milestones, today);
  }
  if (Array.isArray(patch.weeklyObjectives)) {
    updateData.weeklyObjectives = sanitizeWeeklyObjectives(patch.weeklyObjectives);
  }

  try {
    await updateDoc(ref, updateData);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/goals/${goalId}`);
  }

  const workspace = await loadWorkspace();
  const goal = workspace.goals.find((g) => g.id === goalId)!;
  return { goal, workspace };
}

export async function deleteGoalFS(goalId: string): Promise<{ workspace: WorkspaceData }> {
  const uid = requireUid();
  const affectedDates: string[] = [];
  try {
    const q = query(
      collection(db, 'users', uid, 'tasks'),
      where('ownerId', '==', uid),
      where('goalId', '==', goalId),
      limit(200)
    );
    const taskSnap = await getDocs(q);
    const batch = writeBatch(db);
    taskSnap.docs.forEach((d) => {
      const sd = d.data().scheduledDate;
      if (typeof sd === 'string') affectedDates.push(sd);
      batch.delete(d.ref);
    });
    batch.delete(doc(db, 'users', uid, 'goals', goalId));
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}/goals/${goalId}`);
  }
  await syncActivityDates(uid, affectedDates);
  return { workspace: await loadWorkspace() };
}

export async function createTaskFS(input: Record<string, unknown>): Promise<{
  task: Task;
  workspace: WorkspaceData;
}> {
  const uid = requireUid();
  const title = String(input.title || '').trim().slice(0, 200);
  const goalId = String(input.goalId || '').trim();
  if (title.length < 2) throw new Error('Task title must be at least 2 characters.');
  if (!goalId) throw new Error('Please select a valid goal for this task.');

  const taskId = makeId('task');
  const docPayload: Record<string, unknown> = {
    ownerId: uid,
    goalId,
    title,
    description: String(input.description || '').trim().slice(0, 1000),
    estimatedMinutes: clampInt(input.estimatedMinutes, 25, 5, 240),
    priority: VALID_PRIORITIES.has(input.priority as TaskPriority) ? input.priority : 'Medium',
    timeOfDay: VALID_SLOTS.has(input.timeOfDay as TaskTimeOfDay) ? input.timeOfDay : 'Morning',
    scheduledDate: safeDateStr(input.scheduledDate, todayDateStr()),
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (typeof input.milestoneId === 'string' && input.milestoneId.trim()) {
    docPayload.milestoneId = input.milestoneId.trim().slice(0, 128);
  }

  try {
    await setDoc(doc(db, 'users', uid, 'tasks', taskId), docPayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `users/${uid}/tasks/${taskId}`);
  }

  await syncActivityDates(uid, [String(docPayload.scheduledDate)]);
  const workspace = await loadWorkspace();
  const task = workspace.tasks.find((t) => t.id === taskId)!;
  return { task, workspace };
}

export async function updateTaskFS(
  taskId: string,
  patch: Record<string, unknown>
): Promise<{ task: Task; workspace: WorkspaceData }> {
  const uid = requireUid();
  const taskRef = doc(db, 'users', uid, 'tasks', taskId);
  let previousDate: string | undefined;
  try {
    const prevSnap = await getDoc(taskRef);
    if (prevSnap.exists() && typeof prevSnap.data().scheduledDate === 'string') {
      previousDate = prevSnap.data().scheduledDate;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${uid}/tasks/${taskId}`);
  }

  const updateData: Record<string, unknown> = { updatedAt: serverTimestamp() };

  if (typeof patch.title === 'string' && patch.title.trim().length >= 2) {
    updateData.title = patch.title.trim().slice(0, 200);
  }
  if (typeof patch.description === 'string') {
    updateData.description = patch.description.trim().slice(0, 1000);
  }
  if (typeof patch.estimatedMinutes === 'number') {
    updateData.estimatedMinutes = clampInt(patch.estimatedMinutes, 25, 5, 240);
  }
  if (typeof patch.priority === 'string' && VALID_PRIORITIES.has(patch.priority as TaskPriority)) {
    updateData.priority = patch.priority;
  }
  if (typeof patch.timeOfDay === 'string' && VALID_SLOTS.has(patch.timeOfDay as TaskTimeOfDay)) {
    updateData.timeOfDay = patch.timeOfDay;
  }
  if (typeof patch.scheduledDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(patch.scheduledDate)) {
    updateData.scheduledDate = patch.scheduledDate;
  }
  if (typeof patch.status === 'string' && VALID_TASK_STATUSES.has(patch.status as TaskStatus)) {
    updateData.status = patch.status;
    updateData.completedAt = patch.status === 'completed' ? new Date().toISOString() : '';
  }

  try {
    await updateDoc(taskRef, updateData);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/tasks/${taskId}`);
  }

  const nextDate = typeof updateData.scheduledDate === 'string' ? updateData.scheduledDate : previousDate;
  await syncActivityDates(uid, [previousDate, nextDate]);
  const workspace = await loadWorkspace();
  const task = workspace.tasks.find((t) => t.id === taskId)!;
  return { task, workspace };
}

export async function deleteTaskFS(taskId: string): Promise<{ workspace: WorkspaceData }> {
  const uid = requireUid();
  const taskRef = doc(db, 'users', uid, 'tasks', taskId);
  let deletedDate: string | undefined;
  try {
    const prevSnap = await getDoc(taskRef);
    if (prevSnap.exists() && typeof prevSnap.data().scheduledDate === 'string') {
      deletedDate = prevSnap.data().scheduledDate;
    }
    await deleteDoc(taskRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}/tasks/${taskId}`);
  }
  await syncActivityDates(uid, [deletedDate || todayDateStr()]);
  return { workspace: await loadWorkspace() };
}

export async function markAllNotificationsReadFS(): Promise<{ workspace: WorkspaceData }> {
  const uid = requireUid();
  try {
    const q = query(
      collection(db, 'users', uid, 'notifications'),
      where('ownerId', '==', uid),
      where('read', '==', false),
      limit(50)
    );
    const snap = await getDocs(q);
    if (snap.docs.length > 0) {
      const batch = writeBatch(db);
      snap.docs.forEach((d) => batch.update(d.ref, { read: true }));
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/notifications`);
  }
  return { workspace: await loadWorkspace() };
}

export async function updateUserProfileFS(
  patch: Record<string, unknown>
): Promise<{ workspace: WorkspaceData }> {
  const uid = requireUid();
  const updateData: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (typeof patch.name === 'string' && patch.name.trim().length >= 1) {
    updateData.name = patch.name.trim().slice(0, 80);
  }
  if (typeof patch.roleTitle === 'string') {
    updateData.roleTitle = patch.roleTitle.trim().slice(0, 60);
  }
  if (typeof patch.dailyMinutes === 'number') {
    updateData.dailyMinutes = clampInt(patch.dailyMinutes, 45, 10, 480);
  }
  if (patch.theme === 'light' || patch.theme === 'dark' || patch.theme === 'system') {
    updateData.theme = patch.theme;
  }
  if (patch.notifications && typeof patch.notifications === 'object') {
    const n = patch.notifications as Record<string, unknown>;
    updateData.notifications = {
      dailyDigest: Boolean(n.dailyDigest),
      streakReminders: Boolean(n.streakReminders),
      mentorInsights: Boolean(n.mentorInsights),
      milestoneAlerts: Boolean(n.milestoneAlerts),
    };
  }
  if (patch.privacy && typeof patch.privacy === 'object') {
    const p = patch.privacy as Record<string, unknown>;
    updateData.privacy = {
      analyticsEnabled: Boolean(p.analyticsEnabled),
      mentorContextSharing: Boolean(p.mentorContextSharing),
    };
  }

  try {
    await updateDoc(doc(db, 'users', uid), updateData);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
  return { workspace: await loadWorkspace() };
}

export async function saveAIRoadmapToFS(
  requestBody: Record<string, unknown>,
  aiResult: {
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
  }
): Promise<{ goal: Goal; workspace: WorkspaceData }> {
  const uid = requireUid();
  const today = todayDateStr();
  const existingGoalId =
    typeof requestBody.goalId === 'string' && requestBody.goalId.trim()
      ? requestBody.goalId.trim()
      : undefined;
  const goalId = existingGoalId || makeId('goal');

  const goalTitle = String(requestBody.goalTitle || 'New Goal').trim().slice(0, 160);
  const category = safeCategory(requestBody.category);
  const deadline = safeDateStr(requestBody.deadline, addDays(today, 45));
  const dailyMinutes = clampInt(requestBody.dailyMinutes, 45, 15, 360);
  const startingPoint = String(requestBody.startingPoint || 'Starting fresh').trim().slice(0, 200);
  const description = String(
    aiResult.refinedDescription || requestBody.description || goalTitle
  )
    .trim()
    .slice(0, 1000);

  const milestones: Milestone[] = (aiResult.milestones || []).slice(0, 5).map((m, i) => ({
    id: makeId('ms'),
    title: String(m.title || `Milestone ${i + 1}`).trim().slice(0, 160),
    description: String(m.description || '').trim().slice(0, 600),
    dueDate: addDays(today, clampInt(m.daysFromToday, (i + 1) * 10, 3, 180)),
    completed: false,
  }));

  const weeklyObjectives: WeeklyObjective[] = (aiResult.weeklyObjectives || [])
    .slice(0, 6)
    .map((w, i) => ({
      id: makeId('wo'),
      weekNumber: clampInt(w.weekNumber, i + 1, 1, 52),
      title: String(w.title || `Week ${i + 1}`).trim().slice(0, 160),
      focusArea: String(w.focusArea || 'Focus').trim().slice(0, 120),
      completed: false,
    }));

  const resources = sanitizeResources(aiResult.resources);

  const affectedDates: string[] = [today];
  try {
    const batch = writeBatch(db);
    const goalRef = doc(db, 'users', uid, 'goals', goalId);

    if (existingGoalId) {
      batch.update(goalRef, {
        title: goalTitle,
        description,
        category,
        deadline,
        estimatedTimeline: String(aiResult.estimatedTimeline || '6 Weeks').slice(0, 60),
        startingPoint,
        dailyMinutes,
        milestones,
        weeklyObjectives,
        resources,
        updatedAt: serverTimestamp(),
      });
      const oldTasksQ = query(
        collection(db, 'users', uid, 'tasks'),
        where('ownerId', '==', uid),
        where('goalId', '==', existingGoalId),
        limit(100)
      );
      const oldTasksSnap = await getDocs(oldTasksQ);
      oldTasksSnap.docs.forEach((d) => {
        if (d.data().status !== 'completed') {
          const sd = d.data().scheduledDate;
          if (typeof sd === 'string') affectedDates.push(sd);
          batch.delete(d.ref);
        }
      });
    } else {
      batch.set(goalRef, {
        ownerId: uid,
        title: goalTitle,
        description,
        category,
        status: 'active',
        deadline,
        estimatedTimeline: String(aiResult.estimatedTimeline || '6 Weeks').slice(0, 60),
        startingPoint,
        dailyMinutes,
        milestones,
        weeklyObjectives,
        resources,
        createdDate: today,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    (aiResult.tasks || []).slice(0, 7).forEach((t, idx) => {
      const taskId = makeId('task');
      const schedDate = addDays(today, clampInt(t.dayOffset, 0, 0, 7));
      affectedDates.push(schedDate);
      const taskDoc: Record<string, unknown> = {
        ownerId: uid,
        goalId,
        title: String(t.title || `Task ${idx + 1}`).trim().slice(0, 200),
        description: String(t.description || '').trim().slice(0, 1000),
        estimatedMinutes: clampInt(t.estimatedMinutes, 25, 10, 180),
        priority: VALID_PRIORITIES.has(t.priority as TaskPriority) ? t.priority : 'Medium',
        timeOfDay: VALID_SLOTS.has(t.timeOfDay as TaskTimeOfDay)
          ? t.timeOfDay
          : idx < 2
            ? 'Morning'
            : idx < 4
              ? 'Afternoon'
              : 'Evening',
        scheduledDate: schedDate,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (milestones[0]?.id) {
        taskDoc.milestoneId = milestones[0].id;
      }
      batch.set(doc(db, 'users', uid, 'tasks', taskId), taskDoc);
    });

    batch.update(doc(db, 'users', uid), {
      onboardingCompleted: true,
      startingLevel: startingPoint.slice(0, 80),
      dailyMinutes,
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'users', uid, 'notifications', makeId('notif')), {
      ownerId: uid,
      title: existingGoalId ? 'Roadmap Regenerated' : 'AI Roadmap Ready',
      detail: `${goalTitle} structured into ${milestones.length} milestones.`,
      timeAgo: 'Just now',
      read: false,
      targetPage: 'roadmaps',
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}/goals/${goalId}`);
  }

  await syncActivityDates(uid, affectedDates);
  const workspace = await loadWorkspace();
  const goal = workspace.goals.find((g) => g.id === goalId)!;
  return { goal, workspace };
}

export async function saveMentorTurnFS(
  userMessage: string,
  assistantReply: string
): Promise<{ chatHistory: ChatMessage[] }> {
  const uid = requireUid();
  try {
    const batch = writeBatch(db);
    const now1 = new Date().toISOString();
    const now2 = new Date(Date.now() + 10).toISOString();
    batch.set(doc(db, 'users', uid, 'chatMessages', makeId('chat')), {
      ownerId: uid,
      role: 'user',
      content: userMessage.trim().slice(0, 4000),
      createdAtIso: now1,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', uid, 'chatMessages', makeId('chat')), {
      ownerId: uid,
      role: 'assistant',
      content: assistantReply.trim().slice(0, 4000),
      createdAtIso: now2,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}/chatMessages`);
  }
  const ws = await loadWorkspace();
  return { chatHistory: ws.chatHistory };
}

export async function clearMentorHistoryFS(): Promise<{ chatHistory: ChatMessage[] }> {
  const uid = requireUid();
  const name = auth.currentUser?.displayName || 'there';
  try {
    const q = query(
      collection(db, 'users', uid, 'chatMessages'),
      where('ownerId', '==', uid),
      limit(150)
    );
    const snap = await getDocs(q);
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    batch.set(doc(db, 'users', uid, 'chatMessages', makeId('chat')), {
      ownerId: uid,
      role: 'assistant',
      content: `Fresh thread started, ${name}. What part of your roadmap or daily execution would you like to calibrate?`,
      createdAtIso: new Date().toISOString(),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}/chatMessages`);
  }
  const ws = await loadWorkspace();
  return { chatHistory: ws.chatHistory };
}

export async function saveInsightsFS(
  items: Array<{
    title: string;
    recommendation: string;
    impact: string;
    actionLabel: string;
    targetPage: string;
  }>
): Promise<{ insights: AIInsight[] }> {
  const uid = requireUid();
  try {
    const q = query(
      collection(db, 'users', uid, 'insights'),
      where('ownerId', '==', uid),
      limit(30)
    );
    const oldSnap = await getDocs(q);
    const batch = writeBatch(db);
    oldSnap.docs.forEach((d) => batch.delete(d.ref));
    items.slice(0, 3).forEach((item) => {
      batch.set(doc(db, 'users', uid, 'insights', makeId('ins')), {
        ownerId: uid,
        title: String(item.title || 'Insight').slice(0, 160),
        recommendation: String(item.recommendation || '').slice(0, 600),
        impact: String(item.impact || 'Medium impact').slice(0, 120),
        actionLabel: String(item.actionLabel || 'Review').slice(0, 60),
        targetPage: safePage(item.targetPage, 'tasks'),
        createdAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}/insights`);
  }
  const ws = await loadWorkspace();
  return { insights: ws.insights };
}

export async function submitFeedbackFS(input: Record<string, unknown>): Promise<{ ok: true }> {
  const currentUser = auth.currentUser;
  const email = String(input.email || currentUser?.email || '').trim().toLowerCase().slice(0, 160);
  const categoryRaw = String(input.category || 'General');
  const category: FeedbackCategory = VALID_FEEDBACK_CATS.has(categoryRaw as FeedbackCategory)
    ? (categoryRaw as FeedbackCategory)
    : 'General';
  const message = String(input.message || '').trim().slice(0, 1000);

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Please enter a valid email address.');
  }
  if (category === 'Waitlist' && !email) {
    throw new Error('Email is required to join the early access waitlist.');
  }
  if (message.length < 5) {
    throw new Error('Please share a message between 5 and 1000 characters.');
  }

  const fbId = makeId('fb');
  const docPayload: Record<string, unknown> = {
    ownerId: currentUser?.emailVerified ? currentUser.uid : null,
    name: String(input.name || currentUser?.displayName || 'Visitor').trim().slice(0, 80) || 'Visitor',
    email,
    category,
    rating: clampInt(input.rating, 5, 1, 5),
    message,
    createdAtIso: new Date().toISOString(),
    createdAt: serverTimestamp(),
  };
  if (typeof input.planInterest === 'string' && input.planInterest.trim()) {
    docPayload.planInterest = input.planInterest.trim().slice(0, 40);
  }

  try {
    await setDoc(doc(db, 'feedback', fbId), docPayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `feedback/${fbId}`);
  }
  return { ok: true };
}

export async function loadFeedbackSummaryFS() {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in required.');
  const isFounder = user.emailVerified && user.email === ADMIN_EMAIL;

  let snap;
  try {
    const q = isFounder
      ? query(collection(db, 'feedback'), limit(100))
      : query(collection(db, 'feedback'), where('ownerId', '==', user.uid), limit(50));
    snap = await getDocs(q);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'feedback');
  }

  const entries = snap.docs.map((d) => {
    const x = d.data();
    return {
      id: d.id,
      name: String(x.name || 'Visitor'),
      category: (VALID_FEEDBACK_CATS.has(x.category) ? x.category : 'General') as FeedbackCategory,
      planInterest: typeof x.planInterest === 'string' ? x.planInterest : undefined,
      rating: clampInt(x.rating, 5, 1, 5),
      message: String(x.message || ''),
      createdAt: String(x.createdAtIso || ''),
    };
  });

  const totalCount = entries.length;
  const waitlistCount = entries.filter((e) => e.category === 'Waitlist').length;
  const avgRating =
    totalCount === 0
      ? 0
      : Math.round((entries.reduce((s, e) => s + e.rating, 0) / totalCount) * 10) / 10;

  return {
    totalCount,
    waitlistCount,
    avgRating,
    myEntries: entries.slice(0, 20),
  };
}

export async function deleteAccountFS(): Promise<{ ok: true }> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in required.');
  const uid = user.uid;

  const subcollections = [
    'goals',
    'tasks',
    'activityDays',
    'chatMessages',
    'insights',
    'notifications',
    'achievements',
  ];

  try {
    for (const sub of subcollections) {
      const q = query(
        collection(db, 'users', uid, sub),
        where('ownerId', '==', uid),
        limit(300)
      );
      const snap = await getDocs(q);
      if (snap.docs.length > 0) {
        const batch = writeBatch(db);
        snap.docs.forEach((d) => batch.delete(d.ref));
        await batch.commit();
      }
    }
    await deleteDoc(doc(db, 'users', uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
  }

  try {
    await deleteUser(user);
  } catch {
    // If Firebase requires recent login, data is already removed and client will sign out cleanly.
  }

  return { ok: true };
}
