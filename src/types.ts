export type GoalCategory =
  | 'Education'
  | 'Career'
  | 'Business'
  | 'Personal Development'
  | 'Health and Fitness'
  | 'Financial Goals'
  | 'Other';

export const GOAL_CATEGORIES: GoalCategory[] = [
  'Education',
  'Career',
  'Business',
  'Personal Development',
  'Health and Fitness',
  'Financial Goals',
  'Other',
];

export type GoalStatus = 'active' | 'paused' | 'archived' | 'completed';
export type TaskPriority = 'High' | 'Medium' | 'Low';
export type TaskTimeOfDay = 'Morning' | 'Afternoon' | 'Evening';
export type TaskStatus = 'pending' | 'in_progress' | 'completed';
export type ThemePreference = 'light' | 'dark' | 'system';

export interface Milestone {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  completed: boolean;
}

export interface WeeklyObjective {
  id: string;
  weekNumber: number;
  title: string;
  focusArea: string;
  completed: boolean;
}

export interface ResourceItem {
  id: string;
  title: string;
  type: 'Guide' | 'Practice' | 'Reference' | 'Tool';
  duration: string;
  note: string;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  category: GoalCategory;
  status: GoalStatus;
  deadline: string;
  estimatedTimeline: string;
  startingPoint: string;
  dailyMinutes: number;
  milestones: Milestone[];
  weeklyObjectives: WeeklyObjective[];
  resources: ResourceItem[];
  createdAt: string;
}

export interface Task {
  id: string;
  goalId: string;
  milestoneId?: string;
  title: string;
  description: string;
  estimatedMinutes: number;
  priority: TaskPriority;
  timeOfDay: TaskTimeOfDay;
  scheduledDate: string;
  status: TaskStatus;
  completedAt?: string;
}

export interface ActivityDay {
  date: string;
  label: string;
  completedCount: number;
  plannedCount: number;
  minutesFocused: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface AIInsight {
  id: string;
  title: string;
  recommendation: string;
  impact: string;
  actionLabel: string;
  targetPage: AppPage;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  criteria: string;
  unlocked: boolean;
  unlockedAt?: string;
  progressCurrent: number;
  progressTarget: number;
  tier: 'Starter' | 'Momentum' | 'Mastery';
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  timeAgo: string;
  read: boolean;
  targetPage?: AppPage;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  roleTitle: string;
  startingLevel: string;
  dailyMinutes: number;
  onboardingCompleted: boolean;
  theme: ThemePreference;
  notifications: {
    dailyDigest: boolean;
    streakReminders: boolean;
    mentorInsights: boolean;
    milestoneAlerts: boolean;
  };
  privacy: {
    analyticsEnabled: boolean;
    mentorContextSharing: boolean;
  };
  createdAt: string;
}

export interface WorkspaceData {
  user: UserProfile;
  goals: Goal[];
  tasks: Task[];
  activityHistory: ActivityDay[];
  chatHistory: ChatMessage[];
  insights: AIInsight[];
  notifications: NotificationItem[];
  achievements: Achievement[];
  metrics: {
    activeGoalsCount: number;
    tasksCompletedTotal: number;
    tasksCompletedToday: number;
    tasksTotalToday: number;
    currentStreakDays: number;
    overallProgressPercent: number;
  };
}

export type FeedbackCategory = 'General' | 'Feature Request' | 'Bug Report' | 'Waitlist';

export interface FeedbackItem {
  id: string;
  userId?: string;
  name: string;
  email: string;
  category: FeedbackCategory;
  planInterest?: string;
  rating: number;
  message: string;
  createdAt: string;
}

export type AppPage =
  | 'overview'
  | 'goals'
  | 'roadmaps'
  | 'tasks'
  | 'mentor'
  | 'progress'
  | 'achievements'
  | 'launch'
  | 'settings';

export type PublicRoute = 'landing' | 'login' | 'signup' | 'forgot-password';
