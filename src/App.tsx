import { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { AchievementsPage } from './components/AchievementsPage';
import { AnalyticsPage } from './components/AnalyticsPage';
import { AppShell } from './components/AppShell';
import { AuthPages } from './components/AuthPages';
import { GoalsPage } from './components/GoalsPage';
import { LandingPage } from './components/LandingPage';
import { MentorPage } from './components/MentorPage';
import { OnboardingFlow } from './components/OnboardingFlow';
import { OverviewPage } from './components/OverviewPage';
import { RoadmapPage } from './components/RoadmapPage';
import { SettingsPage } from './components/SettingsPage';
import { TasksExecutionPage } from './components/TasksExecutionPage';
import { ToastViewport, type ToastMessage } from './components/Toast';
import { apiRequest } from './lib/api';
import type { AppPage, PublicRoute, WorkspaceData } from './types';

export default function App() {
  // Auth token stored strictly in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceData | null>(null);
  const [publicRoute, setPublicRoute] = useState<PublicRoute>('landing');
  const [activePage, setActivePage] = useState<AppPage>('overview');
  const [selectedRoadmapGoalId, setSelectedRoadmapGoalId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((type: ToastMessage['type'], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Sync theme preference to <html class="dark">
  useEffect(() => {
    const pref = workspace?.user.theme || 'light';
    const root = document.documentElement;
    if (pref === 'dark') {
      root.classList.add('dark');
    } else if (pref === 'light') {
      root.classList.remove('dark');
    } else {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.classList.toggle('dark', prefersDark);
    }
  }, [workspace?.user.theme]);

  const handleAuthSuccess = (nextToken: string, nextWorkspace: WorkspaceData) => {
    setToken(nextToken);
    setWorkspace(nextWorkspace);
    setActivePage('overview');
    setSelectedRoadmapGoalId(nextWorkspace.goals[0]?.id || null);
  };

  const handleExploreDemo = async () => {
    try {
      const res = await apiRequest<{ token: string; workspace: WorkspaceData }>(
        '/api/auth/demo',
        { method: 'POST' }
      );
      handleAuthSuccess(res.token, res.workspace);
      notify('info', 'Entered interactive DOIT demo workspace.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to launch demo.');
    }
  };

  const handleSignOut = () => {
    setToken(null);
    setWorkspace(null);
    setPublicRoute('landing');
    setActivePage('overview');
    document.documentElement.classList.remove('dark');
  };

  const openRoadmapForGoal = (goalId: string) => {
    setSelectedRoadmapGoalId(goalId);
    setActivePage('roadmaps');
  };

  const renderAppContent = () => {
    if (!token || !workspace) return null;

    if (!workspace.user.onboardingCompleted) {
      return (
        <OnboardingFlow
          token={token}
          userName={workspace.user.name}
          onComplete={(updated) => {
            setWorkspace(updated);
            setSelectedRoadmapGoalId(updated.goals[0]?.id || null);
            setActivePage('overview');
          }}
          onNotify={notify}
        />
      );
    }

    return (
      <AppShell
        token={token}
        workspace={workspace}
        activePage={activePage}
        onNavigate={setActivePage}
        onSelectGoalForRoadmap={setSelectedRoadmapGoalId}
        onWorkspaceUpdate={setWorkspace}
        onSignOut={handleSignOut}
      >
        {activePage === 'overview' && (
          <OverviewPage
            token={token}
            workspace={workspace}
            onWorkspaceUpdate={setWorkspace}
            onNavigate={setActivePage}
            onOpenRoadmap={openRoadmapForGoal}
            onNotify={notify}
          />
        )}
        {activePage === 'goals' && (
          <GoalsPage
            token={token}
            workspace={workspace}
            onWorkspaceUpdate={setWorkspace}
            onOpenRoadmap={openRoadmapForGoal}
            onNotify={notify}
          />
        )}
        {activePage === 'roadmaps' && (
          <RoadmapPage
            token={token}
            workspace={workspace}
            selectedGoalId={selectedRoadmapGoalId}
            onSelectGoalId={setSelectedRoadmapGoalId}
            onWorkspaceUpdate={setWorkspace}
            onNotify={notify}
          />
        )}
        {activePage === 'tasks' && (
          <TasksExecutionPage
            token={token}
            workspace={workspace}
            onWorkspaceUpdate={setWorkspace}
            onNotify={notify}
          />
        )}
        {activePage === 'mentor' && (
          <MentorPage
            token={token}
            workspace={workspace}
            onWorkspaceUpdate={setWorkspace}
            onNotify={notify}
          />
        )}
        {activePage === 'progress' && <AnalyticsPage workspace={workspace} />}
        {activePage === 'achievements' && <AchievementsPage workspace={workspace} />}
        {activePage === 'settings' && (
          <SettingsPage
            token={token}
            workspace={workspace}
            onWorkspaceUpdate={setWorkspace}
            onAccountDeleted={handleSignOut}
            onNotify={notify}
          />
        )}
      </AppShell>
    );
  };

  return (
    <MotionConfig reducedMotion="user">
      {!token || !workspace ? (
        publicRoute === 'landing' ? (
          <LandingPage
            onNavigateAuth={(mode) => setPublicRoute(mode)}
            onExploreDemo={handleExploreDemo}
          />
        ) : (
          <AuthPages
            mode={publicRoute}
            onChangeMode={setPublicRoute}
            onAuthSuccess={handleAuthSuccess}
            onNotify={notify}
          />
        )
      ) : (
        renderAppContent()
      )}
      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </MotionConfig>
  );
}
