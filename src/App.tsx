import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { MotionConfig } from 'motion/react';
import { AchievementsPage } from './components/AchievementsPage';
import { AnalyticsPage } from './components/AnalyticsPage';
import { AppShell } from './components/AppShell';
import { AuthPages } from './components/AuthPages';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GoalsPage } from './components/GoalsPage';
import { LandingPage } from './components/LandingPage';
import { LaunchPlaybookPage } from './components/LaunchPlaybookPage';
import { MentorPage } from './components/MentorPage';
import { OnboardingFlow } from './components/OnboardingFlow';
import { OverviewPage } from './components/OverviewPage';
import { RoadmapPage } from './components/RoadmapPage';
import { SettingsPage } from './components/SettingsPage';
import { TasksExecutionPage } from './components/TasksExecutionPage';
import { ToastViewport, type ToastMessage } from './components/Toast';
import { DEMO_SESSION_TOKEN, startLocalDemo } from './lib/demoStore';
import { auth } from './lib/firebase';
import { loadWorkspace } from './lib/firestoreStore';
import type { AppPage, PublicRoute, WorkspaceData } from './types';

const VALID_APP_PAGES = new Set<AppPage>([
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

function readPageFromHash(): AppPage {
  if (typeof window === 'undefined') return 'overview';
  const raw = window.location.hash.replace(/^#\/?/, '').trim() as AppPage;
  return VALID_APP_PAGES.has(raw) ? raw : 'overview';
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceData | null>(null);
  const [publicRoute, setPublicRoute] = useState<PublicRoute>('landing');
  const [activePage, setActivePage] = useState<AppPage>(() => readPageFromHash());
  const [selectedRoadmapGoalId, setSelectedRoadmapGoalId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const demoActiveRef = useRef(false);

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

  // Auth readiness gate: automatically restores Google Sign-In sessions across page refreshes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const ws = await loadWorkspace(firebaseUser);
          setToken(`firebase:${firebaseUser.uid}`);
          setWorkspace(ws);
          setSelectedRoadmapGoalId((prev) => prev || ws.goals[0]?.id || null);
        } catch (err) {
          console.error('Failed to load workspace:', err);
          notify(
            'error',
            'Signed in, but could not load your cloud workspace. Please refresh and try again.'
          );
        }
      } else {
        if (!demoActiveRef.current) {
          setToken(null);
          setWorkspace(null);
        }
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, [notify]);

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

  // Keep active tab synced with URL hash so refreshes and browser back/forward preserve location
  useEffect(() => {
    if (!token || !workspace) return;
    const nextHash = `#${activePage}`;
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  }, [activePage, token, workspace]);

  useEffect(() => {
    const onHashChange = () => {
      const next = readPageFromHash();
      setActivePage(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleAuthSuccess = (nextToken: string, nextWorkspace: WorkspaceData) => {
    demoActiveRef.current = nextToken === DEMO_SESSION_TOKEN;
    setToken(nextToken);
    setWorkspace(nextWorkspace);
    const initialPage = readPageFromHash();
    setActivePage(initialPage);
    setSelectedRoadmapGoalId(nextWorkspace.goals[0]?.id || null);
  };

  const handleExploreDemo = () => {
    const res = startLocalDemo();
    handleAuthSuccess(res.token, res.workspace);
    notify('info', 'Entered isolated ORVETHA AI demo sandbox (changes stay in your browser).');
  };

  const handleSignOut = async () => {
    demoActiveRef.current = false;
    if (token !== DEMO_SESSION_TOKEN && auth.currentUser) {
      await signOut(auth).catch(() => {});
    }
    setToken(null);
    setWorkspace(null);
    setPublicRoute('landing');
    setActivePage('overview');
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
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
        {activePage === 'launch' && (
          <LaunchPlaybookPage
            token={token}
            workspace={workspace}
            onNotify={notify}
          />
        )}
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

  if (!authReady) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[#050507]">
        <Loader2 className="h-6 w-6 animate-spin text-[#A855F7]" />
        <p className="text-sm text-zinc-400">Loading your ORVETHA AI workspace...</p>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        {!token || !workspace ? (
          publicRoute === 'landing' ? (
            <LandingPage
              onNavigateAuth={(mode) => setPublicRoute(mode)}
              onExploreDemo={handleExploreDemo}
              onNotify={notify}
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
    </ErrorBoundary>
  );
}
