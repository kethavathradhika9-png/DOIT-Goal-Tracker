import type {
  ActivityDay,
  AIInsight,
  Achievement,
  ChatMessage,
  Goal,
  NotificationItem,
  Task,
  UserProfile,
  WorkspaceData,
} from '../types';

export const DEMO_SESSION_TOKEN = 'demo-local-session';

function isoDate(offsetDays = 0): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

function dayLabel(dateStr: string): string {
  const d = new Date(`${dateStr}T12:00:00Z`);
  return d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
}

export function computeWorkspaceMetrics(
  goals: Goal[],
  tasks: Task[],
  activityHistory: ActivityDay[],
  unlockedMap: Record<string, string>
): { metrics: WorkspaceData['metrics']; achievements: Achievement[] } {
  const today = isoDate(0);
  const activeGoals = goals.filter((g) => g.status === 'active');
  const todayTasks = tasks.filter((t) => t.scheduledDate === today);
  const completedToday = todayTasks.filter((t) => t.status === 'completed').length;
  const completedTotal = tasks.filter((t) => t.status === 'completed').length;

  const sorted = [...activityHistory].sort((a, b) => (a.date < b.date ? 1 : -1));
  let streak = 0;
  for (let i = 0; i < sorted.length; i++) {
    if (sorted[i].completedCount > 0) streak++;
    else if (i === 0) continue;
    else break;
  }

  let overallProgress = 0;
  if (activeGoals.length > 0) {
    const sum = activeGoals.reduce((acc, g) => {
      const gTasks = tasks.filter((t) => t.goalId === g.id);
      const totalMs = g.milestones.length;
      const doneMs = g.milestones.filter((m) => m.completed).length;
      if (gTasks.length === 0 && totalMs === 0) return acc + (g.status === 'completed' ? 100 : 0);
      if (gTasks.length === 0) return acc + Math.round((doneMs / totalMs) * 100);
      if (totalMs === 0) {
        const doneT = gTasks.filter((t) => t.status === 'completed').length;
        return acc + Math.round((doneT / gTasks.length) * 100);
      }
      const doneT = gTasks.filter((t) => t.status === 'completed').length;
      return acc + Math.round(((doneT / gTasks.length) * 0.6 + (doneMs / totalMs) * 0.4) * 100);
    }, 0);
    overallProgress = Math.round(sum / activeGoals.length);
  }

  const completedGoalsCount = goals.filter((g) => g.status === 'completed').length;
  const totalMilestonesDone = goals.reduce(
    (s, g) => s + g.milestones.filter((m) => m.completed).length,
    0
  );
  const roadmapsWithMs = goals.filter((g) => g.milestones.length >= 2).length;

  const defs: Array<Omit<Achievement, 'unlocked' | 'unlockedAt'>> = [
    {
      id: 'first-step',
      title: 'First Step',
      description: 'Complete your very first scheduled daily action.',
      criteria: 'Complete 1 task',
      progressCurrent: Math.min(completedTotal, 1),
      progressTarget: 1,
      tier: 'Starter',
    },
    {
      id: 'first-goal',
      title: 'Goal Setter',
      description: 'Define your first structured goal in ORVETHA AI.',
      criteria: 'Create 1 goal',
      progressCurrent: Math.min(goals.length, 1),
      progressTarget: 1,
      tier: 'Starter',
    },
    {
      id: 'roadmap-architect',
      title: 'Roadmap Architect',
      description: 'Structure a goal with milestones and daily actions.',
      criteria: 'Have 1 goal with 2+ milestones',
      progressCurrent: Math.min(roadmapsWithMs, 1),
      progressTarget: 1,
      tier: 'Starter',
    },
    {
      id: 'consistency-starter',
      title: 'Consistency Starter',
      description: 'Build an unbroken 3-day execution streak.',
      criteria: '3-day streak',
      progressCurrent: Math.min(streak, 3),
      progressTarget: 3,
      tier: 'Momentum',
    },
    {
      id: 'momentum-builder',
      title: 'Momentum Builder',
      description: 'Finish 10 focused daily tasks across your goals.',
      criteria: 'Complete 10 tasks',
      progressCurrent: Math.min(completedTotal, 10),
      progressTarget: 10,
      tier: 'Momentum',
    },
    {
      id: 'seven-day-progress',
      title: '7-Day Progress',
      description: 'Keep moving forward for a full week without breaking stride.',
      criteria: '7-day streak',
      progressCurrent: Math.min(streak, 7),
      progressTarget: 7,
      tier: 'Momentum',
    },
    {
      id: 'milestone-achiever',
      title: 'Milestone Achiever',
      description: 'Check off 5 meaningful milestones on your roadmaps.',
      criteria: 'Complete 5 milestones',
      progressCurrent: Math.min(totalMilestonesDone, 5),
      progressTarget: 5,
      tier: 'Mastery',
    },
    {
      id: 'goal-completer',
      title: 'Goal Completer',
      description: 'Bring a goal from intention all the way to completion.',
      criteria: 'Complete 1 goal',
      progressCurrent: Math.min(completedGoalsCount, 1),
      progressTarget: 1,
      tier: 'Mastery',
    },
  ];

  const achievements: Achievement[] = defs.map((d) => {
    const unlocked = d.progressCurrent >= d.progressTarget || Boolean(unlockedMap[d.id]);
    return {
      ...d,
      unlocked,
      unlockedAt: unlocked ? unlockedMap[d.id] || today : undefined,
    };
  });

  return {
    metrics: {
      activeGoalsCount: activeGoals.length,
      tasksCompletedTotal: completedTotal,
      tasksCompletedToday: completedToday,
      tasksTotalToday: todayTasks.length,
      currentStreakDays: streak,
      overallProgressPercent: overallProgress,
    },
    achievements,
  };
}

interface LocalDemoState {
  user: UserProfile;
  goals: Goal[];
  tasks: Task[];
  activityHistory: ActivityDay[];
  chatHistory: ChatMessage[];
  insights: AIInsight[];
  notifications: NotificationItem[];
  unlockedAchievements: Record<string, string>;
}

let demoState: LocalDemoState | null = null;

function createFreshDemoState(): LocalDemoState {
  const today = isoDate(0);
  const g1 = 'demo-goal-placements';
  const g2 = 'demo-goal-saas';

  const goals: Goal[] = [
    {
      id: g1,
      title: 'Crack Campus Placements & DSA Prep',
      description: 'Build reliable problem-solving speed, core CS fundamentals, and interview clarity.',
      category: 'Career',
      status: 'active',
      deadline: isoDate(42),
      estimatedTimeline: '6 Weeks',
      startingPoint: 'Comfortable with basics, starting timed practice',
      dailyMinutes: 60,
      milestones: [
        {
          id: 'dm-1',
          title: 'Arrays, Strings & Hashing Mastery',
          description: 'Solve 25 core pattern problems cleanly without hints.',
          dueDate: isoDate(10),
          completed: true,
        },
        {
          id: 'dm-2',
          title: 'Trees, Graphs & DP Foundations',
          description: 'Complete structured BFS/DFS and intro dynamic programming sheet.',
          dueDate: isoDate(24),
          completed: false,
        },
        {
          id: 'dm-3',
          title: 'Mock Interviews & Resume Polish',
          description: 'Run 4 timed mock interviews and refine 1-page ATS resume.',
          dueDate: isoDate(40),
          completed: false,
        },
      ],
      weeklyObjectives: [
        { id: 'dwo-1', weekNumber: 1, title: 'Lock in daily 60-min DSA rhythm', focusArea: 'Patterns', completed: true },
        { id: 'dwo-2', weekNumber: 2, title: 'Master recursion & tree traversals', focusArea: 'Trees', completed: false },
      ],
      resources: [
        { id: 'dr-1', title: 'Top 50 Interview Patterns Checklist', type: 'Guide', duration: '25 min', note: 'Review before timed sets.' },
        { id: 'dr-2', title: 'One-Page CS Resume Rubric', type: 'Tool', duration: '20 min', note: 'Highlight impact with metrics.' },
      ],
      createdAt: isoDate(-10),
    },
    {
      id: g2,
      title: 'Launch First 10 Beta Users for ORVETHA AI',
      description: 'Ship a reliable free version and collect honest feedback from classmates and builders.',
      category: 'Business',
      status: 'active',
      deadline: isoDate(28),
      estimatedTimeline: '4 Weeks',
      startingPoint: 'Working prototype live on free tier',
      dailyMinutes: 45,
      milestones: [
        {
          id: 'dm-4',
          title: 'Share Demo with 5 Classmates',
          description: 'Watch them create one goal and note confusion points.',
          dueDate: isoDate(7),
          completed: false,
        },
        {
          id: 'dm-5',
          title: 'Ship Top 3 Feedback Fixes',
          description: 'Resolve highest-friction UX bugs from first beta wave.',
          dueDate: isoDate(21),
          completed: false,
        },
      ],
      weeklyObjectives: [
        { id: 'dwo-3', weekNumber: 1, title: 'Onboard first 5 testers', focusArea: 'Discovery', completed: false },
      ],
      resources: [],
      createdAt: isoDate(-5),
    },
  ];

  const tasks: Task[] = [
    {
      id: 'dt-1',
      goalId: g1,
      milestoneId: 'dm-2',
      title: 'Solve 2 binary tree traversal problems',
      description: 'Focus on clean recursive and iterative implementations.',
      estimatedMinutes: 35,
      priority: 'High',
      timeOfDay: 'Morning',
      scheduledDate: today,
      status: 'completed',
      completedAt: new Date().toISOString(),
    },
    {
      id: 'dt-2',
      goalId: g1,
      milestoneId: 'dm-2',
      title: 'Revise SQL joins and indexing notes',
      description: 'Summarize key interview questions on one sheet.',
      estimatedMinutes: 25,
      priority: 'Medium',
      timeOfDay: 'Afternoon',
      scheduledDate: today,
      status: 'pending',
    },
    {
      id: 'dt-3',
      goalId: g2,
      milestoneId: 'dm-4',
      title: 'Message 3 classmates to test ORVETHA AI',
      description: 'Share the live link and ask for one honest critique.',
      estimatedMinutes: 20,
      priority: 'High',
      timeOfDay: 'Evening',
      scheduledDate: today,
      status: 'pending',
    },
    {
      id: 'dt-4',
      goalId: g1,
      milestoneId: 'dm-3',
      title: 'Update project impact bullets on resume',
      description: 'Quantify live deployment and user testing outcomes.',
      estimatedMinutes: 30,
      priority: 'Medium',
      timeOfDay: 'Morning',
      scheduledDate: isoDate(1),
      status: 'pending',
    },
  ];

  const activityHistory: ActivityDay[] = [];
  const counts = [2, 1, 3, 2, 0, 2, 3, 2, 1, 3, 2, 2, 3, 1];
  for (let i = 13; i >= 0; i--) {
    const date = isoDate(-i);
    const completedCount = counts[13 - i] ?? 1;
    activityHistory.push({
      date,
      label: dayLabel(date),
      completedCount,
      plannedCount: Math.max(completedCount, i === 0 ? 3 : 2),
      minutesFocused: completedCount * 25,
    });
  }

  return {
    user: {
      id: 'demo-local-user',
      name: 'Alex Rivera (Demo)',
      email: 'demo-preview@local.only',
      avatarUrl: '/src/assets/images/avatar_user_profile_1796313144143.jpg',
      roleTitle: 'Final-Year CS Student & Founder',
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
      createdAt: isoDate(-14),
    },
    goals,
    tasks,
    activityHistory,
    chatHistory: [
      {
        id: 'dc-1',
        role: 'assistant',
        content:
          'Welcome to the isolated ORVETHA AI demo sandbox! Everything you try here stays safely in your browser. Sign in with Google anytime to save real goals to the cloud and unlock live Gemini AI planning.',
        createdAt: new Date().toISOString(),
      },
    ],
    insights: [
      {
        id: 'di-1',
        title: 'Morning momentum is active',
        recommendation: 'You already finished your top DSA morning task. Protect 20 minutes this evening for outreach.',
        impact: 'High impact',
        actionLabel: 'Open Today’s Tasks',
        targetPage: 'tasks',
      },
      {
        id: 'di-2',
        title: 'First 5 testers milestone ahead',
        recommendation: 'Sending 3 short personal invites beats waiting for perfection before launch.',
        impact: 'Medium impact',
        actionLabel: 'Review Roadmap',
        targetPage: 'roadmaps',
      },
    ],
    notifications: [
      {
        id: 'dn-1',
        title: 'Demo Sandbox Active',
        detail: 'Changes here stay in your own browser session and never affect other users.',
        timeAgo: 'Just now',
        read: false,
        targetPage: 'overview',
      },
    ],
    unlockedAchievements: {
      'first-step': isoDate(-10),
      'first-goal': isoDate(-10),
      'roadmap-architect': isoDate(-9),
    },
  };
}

function buildDemoWorkspace(): WorkspaceData {
  if (!demoState) demoState = createFreshDemoState();
  const today = isoDate(0);
  const todayTasks = demoState.tasks.filter((t) => t.scheduledDate === today);
  const completedToday = todayTasks.filter((t) => t.status === 'completed');
  const day = demoState.activityHistory.find((d) => d.date === today);
  if (day) {
    day.completedCount = completedToday.length;
    day.plannedCount = todayTasks.length;
    day.minutesFocused = completedToday.reduce((s, t) => s + t.estimatedMinutes, 0);
  }
  const { metrics, achievements } = computeWorkspaceMetrics(
    demoState.goals,
    demoState.tasks,
    demoState.activityHistory,
    demoState.unlockedAchievements
  );
  return {
    user: { ...demoState.user },
    goals: demoState.goals.map((g) => ({ ...g })),
    tasks: demoState.tasks.map((t) => ({ ...t })),
    activityHistory: demoState.activityHistory.map((d) => ({ ...d })),
    chatHistory: demoState.chatHistory.map((c) => ({ ...c })),
    insights: demoState.insights.map((i) => ({ ...i })),
    notifications: demoState.notifications.map((n) => ({ ...n })),
    achievements,
    metrics,
  };
}

export function startLocalDemo(): { token: string; workspace: WorkspaceData } {
  demoState = createFreshDemoState();
  return { token: DEMO_SESSION_TOKEN, workspace: buildDemoWorkspace() };
}

export function handleDemoApiRequest<T>(
  path: string,
  method: string,
  body: Record<string, unknown> | undefined
): T {
  if (!demoState) demoState = createFreshDemoState();
  const today = isoDate(0);

  if (path === '/api/workspace' && method === 'GET') {
    return { workspace: buildDemoWorkspace() } as T;
  }
  if (path === '/api/onboarding/complete' && method === 'POST') {
    demoState.user.onboardingCompleted = true;
    return { workspace: buildDemoWorkspace() } as T;
  }
  if (path === '/api/notifications/read-all' && method === 'POST') {
    demoState.notifications = demoState.notifications.map((n) => ({ ...n, read: true }));
    return { workspace: buildDemoWorkspace() } as T;
  }
  if (path === '/api/user/profile' && method === 'PUT') {
    if (typeof body?.name === 'string' && body.name.trim().length >= 2) {
      demoState.user.name = body.name.trim().slice(0, 80);
    }
    if (typeof body?.roleTitle === 'string') {
      demoState.user.roleTitle = body.roleTitle.trim().slice(0, 60);
    }
    if (typeof body?.dailyMinutes === 'number') {
      demoState.user.dailyMinutes = Math.max(10, Math.min(360, Math.round(body.dailyMinutes)));
    }
    if (body?.theme === 'light' || body?.theme === 'dark' || body?.theme === 'system') {
      demoState.user.theme = body.theme;
    }
    if (body?.notifications && typeof body.notifications === 'object') {
      const n = body.notifications as Record<string, unknown>;
      demoState.user.notifications = {
        dailyDigest: Boolean(n.dailyDigest),
        streakReminders: Boolean(n.streakReminders),
        mentorInsights: Boolean(n.mentorInsights),
        milestoneAlerts: Boolean(n.milestoneAlerts),
      };
    }
    if (body?.privacy && typeof body.privacy === 'object') {
      const p = body.privacy as Record<string, unknown>;
      demoState.user.privacy = {
        analyticsEnabled: Boolean(p.analyticsEnabled),
        mentorContextSharing: Boolean(p.mentorContextSharing),
      };
    }
    return { workspace: buildDemoWorkspace() } as T;
  }
  if (path === '/api/user/password' && method === 'PUT') {
    throw new Error('Password editing is disabled in the demo sandbox. Sign in with Google for a real account.');
  }
  if (path === '/api/user/account' && method === 'DELETE') {
    demoState = null;
    return { ok: true } as T;
  }
  if (path === '/api/goals' && method === 'POST') {
    const id = `demo-goal-${Date.now()}`;
    const title = String(body?.title || 'New Goal').trim().slice(0, 160);
    const goal: Goal = {
      id,
      title,
      description: String(body?.description || title).trim().slice(0, 1000),
      category: (body?.category as Goal['category']) || 'Personal Development',
      status: 'active',
      deadline: typeof body?.deadline === 'string' ? body.deadline : isoDate(30),
      estimatedTimeline: '4 Weeks',
      startingPoint: String(body?.startingPoint || 'Starting fresh').slice(0, 200),
      dailyMinutes: Math.max(10, Math.min(360, Number(body?.dailyMinutes) || 45)),
      milestones: [
        {
          id: `dm-${Date.now()}`,
          title: 'Initial Setup & Baseline',
          description: 'Take the first focused step toward this goal.',
          dueDate: isoDate(10),
          completed: false,
        },
      ],
      weeklyObjectives: [],
      resources: [],
      createdAt: today,
    };
    demoState.goals.unshift(goal);
    return { goal, workspace: buildDemoWorkspace() } as T;
  }
  if (path.startsWith('/api/goals/') && method === 'PUT') {
    const id = path.slice('/api/goals/'.length);
    demoState.goals = demoState.goals.map((g) => (g.id === id ? { ...g, ...(body as Partial<Goal>) } : g));
    const goal = demoState.goals.find((g) => g.id === id);
    return { goal, workspace: buildDemoWorkspace() } as T;
  }
  if (path.startsWith('/api/goals/') && method === 'DELETE') {
    const id = path.slice('/api/goals/'.length);
    demoState.goals = demoState.goals.filter((g) => g.id !== id);
    demoState.tasks = demoState.tasks.filter((t) => t.goalId !== id);
    return { workspace: buildDemoWorkspace() } as T;
  }
  if (path === '/api/tasks' && method === 'POST') {
    const task: Task = {
      id: `dt-${Date.now()}`,
      goalId: String(body?.goalId || demoState.goals[0]?.id || ''),
      title: String(body?.title || 'Focused Action').trim().slice(0, 200),
      description: String(body?.description || '').trim().slice(0, 1000),
      estimatedMinutes: Math.max(5, Math.min(240, Number(body?.estimatedMinutes) || 25)),
      priority: (body?.priority as Task['priority']) || 'Medium',
      timeOfDay: (body?.timeOfDay as Task['timeOfDay']) || 'Morning',
      scheduledDate: typeof body?.scheduledDate === 'string' ? body.scheduledDate : today,
      status: 'pending',
    };
    demoState.tasks.unshift(task);
    return { task, workspace: buildDemoWorkspace() } as T;
  }
  if (path.startsWith('/api/tasks/') && method === 'PUT') {
    const id = path.slice('/api/tasks/'.length);
    demoState.tasks = demoState.tasks.map((t) => {
      if (t.id !== id) return t;
      const nextStatus = (body?.status as Task['status']) || t.status;
      return {
        ...t,
        ...(body as Partial<Task>),
        status: nextStatus,
        completedAt: nextStatus === 'completed' ? new Date().toISOString() : undefined,
      };
    });
    const task = demoState.tasks.find((t) => t.id === id);
    return { task, workspace: buildDemoWorkspace() } as T;
  }
  if (path.startsWith('/api/tasks/') && method === 'DELETE') {
    const id = path.slice('/api/tasks/'.length);
    demoState.tasks = demoState.tasks.filter((t) => t.id !== id);
    return { workspace: buildDemoWorkspace() } as T;
  }
  if (path === '/api/ai/mentor/history' && method === 'DELETE') {
    demoState.chatHistory = [
      {
        id: `dc-${Date.now()}`,
        role: 'assistant',
        content: 'Demo thread cleared. Sign in with Google to chat with the live Gemini AI Mentor.',
        createdAt: new Date().toISOString(),
      },
    ];
    return { chatHistory: demoState.chatHistory } as T;
  }
  if (path === '/api/feedback/summary' && method === 'GET') {
    return { totalCount: 0, waitlistCount: 0, avgRating: 0, myEntries: [] } as T;
  }
  if (path.startsWith('/api/ai/')) {
    throw new Error('Sign in with Google to use live Gemini AI features (keeps demo mode safe from spam).');
  }
  throw new Error('Unsupported demo action.');
}
