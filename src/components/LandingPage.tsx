import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  Award,
  BarChart3,
  Bot,
  CalendarCheck2,
  Check,
  CheckCircle2,
  Compass,
  Menu,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { BrandMark } from './BrandMark';

interface LandingPageProps {
  onNavigateAuth: (mode: 'login' | 'signup') => void;
  onExploreDemo: () => void;
}

const PREVIEW_TASKS_INIT = [
  {
    id: 'p1',
    title: 'Map Distributed Cache Invalidation Rules',
    goal: 'Staff Systems Architecture',
    minutes: 35,
    priority: 'High',
    done: true,
  },
  {
    id: 'p2',
    title: 'Implement RequestVote RPC Unit Tests',
    goal: 'Staff Systems Architecture',
    minutes: 45,
    priority: 'High',
    done: false,
  },
  {
    id: 'p3',
    title: '8km Zone 2 Aerobic Base Run',
    goal: 'Sub-1:50 Half Marathon',
    minutes: 45,
    priority: 'Medium',
    done: false,
  },
];

const WEEKLY_BARS = [
  { day: 'Mon', done: 4, max: 5 },
  { day: 'Tue', done: 5, max: 5 },
  { day: 'Wed', done: 3, max: 5 },
  { day: 'Thu', done: 4, max: 5 },
  { day: 'Fri', done: 5, max: 5 },
  { day: 'Sat', done: 3, max: 5 },
  { day: 'Sun', done: 4, max: 5 },
];

type PreviewTab = 'overview' | 'roadmap' | 'mentor' | 'analytics';
type LegalModal = null | 'privacy' | 'terms' | 'contact';

export const LandingPage: React.FC<LandingPageProps> = ({
  onNavigateAuth,
  onExploreDemo,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [previewTasks, setPreviewTasks] = useState(PREVIEW_TASKS_INIT);
  const [activePreviewTab, setActivePreviewTab] = useState<PreviewTab>('overview');
  const [legalModal, setLegalModal] = useState<LegalModal>(null);
  const [contactSent, setContactSent] = useState(false);
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');

  const togglePreviewTask = (id: string) => {
    setPreviewTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  };

  const completedPreviewCount = previewTasks.filter((t) => t.done).length;
  const previewProgressPct = Math.round(
    64 + (completedPreviewCount / previewTasks.length) * 14
  );

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactEmail.trim() || !contactMessage.trim()) return;
    setContactSent(true);
    setContactEmail('');
    setContactMessage('');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B0F19] text-[#111827] dark:text-slate-100">
      {/* A. Sticky Top Navigation Bar (3-zone contract) */}
      <header className="sticky top-0 z-40 border-b border-[#E5E7EB] dark:border-slate-800 bg-[#F8FAFC]/90 dark:bg-[#0B0F19]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-3.5">
          <a href="#home" aria-label="DOIT Home" className="shrink-0">
            <BrandMark size="md" />
          </a>

          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#64748B] dark:text-slate-400"
          >
            <a
              href="#home"
              className="hover:text-[#111827] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Home
            </a>
            <a
              href="#how-it-works"
              className="hover:text-[#111827] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#features"
              className="hover:text-[#111827] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#about"
              className="hover:text-[#111827] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              About
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateAuth('login')}
              className="px-3 py-2 text-sm font-medium text-[#111827] dark:text-slate-200 hover:text-[#4F46E5] dark:hover:text-indigo-400 transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onNavigateAuth('signup')}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#4F46E5] hover:bg-[#4338CA] rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-xs"
            >
              Get Started
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center rounded-lg p-2 text-[#111827] dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden border-t border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-950 px-6 py-4 space-y-3"
            >
              <div className="flex flex-col gap-2 text-sm font-medium">
                <a
                  href="#home"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 text-[#111827] dark:text-slate-200"
                >
                  Home
                </a>
                <a
                  href="#how-it-works"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 text-[#111827] dark:text-slate-200"
                >
                  How It Works
                </a>
                <a
                  href="#features"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 text-[#111827] dark:text-slate-200"
                >
                  Features
                </a>
                <a
                  href="#about"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 text-[#111827] dark:text-slate-200"
                >
                  About
                </a>
              </div>
              <div className="pt-2 border-t border-[#E5E7EB] dark:border-slate-800 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onNavigateAuth('login');
                  }}
                  className="flex-1 py-2.5 text-sm font-medium border border-[#E5E7EB] dark:border-slate-700 rounded-lg text-[#111827] dark:text-slate-100"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onNavigateAuth('signup');
                  }}
                  className="flex-1 py-2.5 text-sm font-semibold text-white bg-[#4F46E5] rounded-lg"
                >
                  Get Started
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* B. Hero Section */}
      <section id="home" className="mx-auto max-w-7xl px-6 pt-14 pb-20 lg:pt-20 lg:pb-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-6 space-y-7">
            <p className="text-sm font-medium text-[#4F46E5] dark:text-indigo-400 tracking-tight">
              From Intention to Achievement · Stop Planning Forever. Start Making Progress.
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-[-0.03em] leading-[1.08] text-[#111827] dark:text-white text-balance">
              Your Goals Deserve More Than Just Plans.
            </h1>
            <p className="text-base sm:text-lg text-[#64748B] dark:text-slate-400 leading-relaxed max-w-xl">
              Turn your ambitions into achievable daily actions with an intelligent platform that
              helps you plan, execute, adapt and grow.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={() => onNavigateAuth('signup')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] px-6 py-3 text-sm font-semibold text-white transition-colors shadow-sm whitespace-nowrap shrink-0"
              >
                Start Your Journey
                <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-5 py-3 text-sm font-semibold text-[#111827] dark:text-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                Explore How It Works
              </a>
            </div>
            <div className="pt-2 flex items-center gap-6 text-xs text-[#64748B] dark:text-slate-400">
              <button
                type="button"
                onClick={onExploreDemo}
                className="font-medium text-[#2563EB] dark:text-blue-400 hover:underline underline-offset-4"
              >
                Or launch the interactive demo workspace →
              </button>
            </div>
          </div>

          {/* Right Live Interactive Dashboard Preview */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_20px_60px_-24px_rgba(17,24,39,0.14)] overflow-hidden">
              {/* Preview Window Bar */}
              <div className="flex items-center justify-between border-b border-[#E5E7EB] dark:border-slate-800 px-5 py-3 bg-[#F8FAFC] dark:bg-slate-950/60">
                <div className="flex items-center gap-2 text-xs font-medium text-[#64748B] dark:text-slate-400">
                  <span className="font-semibold text-[#111827] dark:text-slate-100">
                    DOIT Workspace
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Today’s Focus</span>
                </div>
                <span className="text-xs font-mono tabular-nums font-medium text-[#16A34A]">
                  {previewProgressPct}% Overall Progress
                </span>
              </div>

              <div className="p-5 sm:p-6 space-y-5">
                {/* Active Goals + Weekly Activity Split */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Active Goals */}
                  <div className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#64748B] dark:text-slate-400">
                        Active Goals
                      </span>
                      <span className="text-xs font-mono tabular-nums font-semibold text-[#111827] dark:text-white">
                        3 Active
                      </span>
                    </div>
                    <div className="space-y-2.5">
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-medium text-[#111827] dark:text-slate-200 truncate pr-2">
                            Distributed Systems
                          </span>
                          <span className="font-mono tabular-nums text-[#4F46E5] dark:text-indigo-400">
                            72%
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div className="h-full w-[72%] rounded-full bg-[#4F46E5]" />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-medium text-[#111827] dark:text-slate-200 truncate pr-2">
                            Half Marathon Prep
                          </span>
                          <span className="font-mono tabular-nums text-[#2563EB] dark:text-blue-400">
                            58%
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div className="h-full w-[58%] rounded-full bg-[#2563EB]" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Weekly Activity */}
                  <div className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 p-4 flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-semibold text-[#64748B] dark:text-slate-400">
                        Weekly Activity
                      </span>
                      <span className="text-xs font-mono tabular-nums text-[#16A34A] font-medium">
                        28 tasks done
                      </span>
                    </div>
                    <div className="flex items-end justify-between gap-2 h-20 pt-2">
                      {WEEKLY_BARS.map((b) => (
                        <div key={b.day} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                          <div className="w-full max-w-[18px] bg-slate-100 dark:bg-slate-800 rounded-sm h-14 flex items-end overflow-hidden">
                            <div
                              className="w-full bg-[#4F46E5] rounded-sm transition-all"
                              style={{ height: `${(b.done / b.max) * 100}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-mono text-[#64748B] dark:text-slate-400">
                            {b.day[0]}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Today's Interactive Tasks */}
                <div className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-2.5 bg-[#F8FAFC] dark:bg-slate-950/50 border-b border-[#E5E7EB] dark:border-slate-800">
                    <span className="text-xs font-semibold text-[#111827] dark:text-slate-200">
                      Today’s Tasks (Click to test)
                    </span>
                    <span className="text-xs font-mono tabular-nums text-[#64748B] dark:text-slate-400">
                      {completedPreviewCount}/{previewTasks.length} completed
                    </span>
                  </div>
                  <div className="divide-y divide-[#E5E7EB] dark:divide-slate-800">
                    {previewTasks.map((task) => (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => togglePreviewTask(task.id)}
                        className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`h-4 w-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                              task.done
                                ? 'bg-[#16A34A] border-[#16A34A] text-white'
                                : 'border-slate-300 dark:border-slate-600'
                            }`}
                          >
                            {task.done && <Check className="h-3 w-3" />}
                          </span>
                          <span
                            className={`text-sm truncate ${
                              task.done
                                ? 'line-through text-[#64748B] dark:text-slate-500'
                                : 'text-[#111827] dark:text-slate-100 font-medium'
                            }`}
                          >
                            {task.title}
                          </span>
                        </div>
                        <span className="text-xs font-mono tabular-nums text-[#64748B] dark:text-slate-400 shrink-0">
                          {task.minutes}m · {task.priority}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* AI Recommendation Strip */}
                <div className="rounded-xl bg-[#4F46E5]/[0.06] dark:bg-indigo-500/10 border border-[#4F46E5]/20 px-4 py-3 flex items-start gap-3">
                  <Sparkles className="h-4 w-4 text-[#4F46E5] dark:text-indigo-400 mt-0.5 shrink-0" />
                  <div className="text-xs leading-relaxed">
                    <span className="font-semibold text-[#111827] dark:text-white">
                      AI Mentor Recommendation:
                    </span>{' '}
                    <span className="text-[#64748B] dark:text-slate-300">
                      Your morning focus window completes 84% of High-priority milestones. Finish
                      the RequestVote RPC tests before your afternoon run.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* C. Trust and Value Section */}
      <section
        id="about"
        className="border-y border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900/50"
      >
        <div className="mx-auto max-w-7xl px-6 py-20 lg:py-24">
          <div className="max-w-2xl mb-14 space-y-3">
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111827] dark:text-white text-balance">
              Make Progress That Actually Matters.
            </h2>
            <p className="text-base text-[#64748B] dark:text-slate-400 leading-relaxed">
              Most productivity tools collect endless lists. DOIT translates long-range ambition
              into calibrated daily momentum.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-[#E5E7EB] dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-800 rounded-2xl overflow-hidden">
            {[
              {
                num: '01',
                title: 'Clarity',
                subtitle: 'Know exactly what to do.',
                detail:
                  'Break ambiguous goals into sequenced milestones and realistic daily actions calibrated to your calendar and energy.',
              },
              {
                num: '02',
                title: 'Consistency',
                subtitle: 'Turn actions into habits.',
                detail:
                  'Structured Morning, Afternoon, and Evening execution blocks eliminate decision fatigue and build durable streaks.',
              },
              {
                num: '03',
                title: 'Progress',
                subtitle: 'See how far you’ve come.',
                detail:
                  'Measure real milestone velocity, daily focus minutes, and goal completion trends instead of vanity checkboxes.',
              },
            ].map((item) => (
              <div
                key={item.num}
                className="bg-white dark:bg-slate-900 p-8 lg:p-10 flex flex-col justify-between gap-6"
              >
                <div className="space-y-3">
                  <span className="font-mono text-xs font-semibold text-[#4F46E5] dark:text-indigo-400">
                    {item.num}
                  </span>
                  <h3 className="font-display text-xl font-bold text-[#111827] dark:text-white">
                    {item.title} — {item.subtitle}
                  </h3>
                  <p className="text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* D. How It Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-6 py-20 lg:py-24">
        <div className="max-w-2xl mb-14 space-y-3">
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111827] dark:text-white">
            From Intention to Achievement in Four Steps.
          </h2>
          <p className="text-base text-[#64748B] dark:text-slate-400">
            A calm, repeatable operating loop designed for ambitious individuals.
          </p>
        </div>

        <div className="relative grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Connecting line on desktop */}
          <div
            aria-hidden="true"
            className="hidden md:block absolute top-5 left-6 right-6 h-px bg-[#E5E7EB] dark:bg-slate-800"
          />

          {[
            {
              step: '01',
              title: 'Define Your Goal',
              desc: 'State what you want to achieve, where you are starting from, and your realistic daily time budget.',
            },
            {
              step: '02',
              title: 'Get Your AI Roadmap',
              desc: 'DOIT structures milestones, weekly objectives, curated resources, and right-sized daily tasks.',
            },
            {
              step: '03',
              title: 'Take Daily Action',
              desc: 'Execute focused priorities across morning, afternoon, and evening blocks with zero clutter.',
            },
            {
              step: '04',
              title: 'Track Your Progress',
              desc: 'Adapt schedules with your AI Mentor, verify milestone completion, and build lasting consistency.',
            },
          ].map((s) => (
            <div key={s.step} className="relative flex md:flex-col gap-4 md:gap-5">
              <div className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs font-bold text-[#4F46E5] dark:text-indigo-400">
                {s.step}
              </div>
              <div className="space-y-1.5">
                <h3 className="font-display text-base font-bold text-[#111827] dark:text-white">
                  {s.step} – {s.title}
                </h3>
                <p className="text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
                  {s.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* E. Feature Showcase */}
      <section
        id="features"
        className="border-t border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900/40"
      >
        <div className="mx-auto max-w-7xl px-6 py-20 lg:py-24">
          <div className="max-w-2xl mb-14 space-y-3">
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111827] dark:text-white">
              Engineered for Daily Follow-Through.
            </h2>
            <p className="text-base text-[#64748B] dark:text-slate-400">
              Every module in DOIT works together around one shared model of your goals and capacity.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: Target,
                title: 'AI Goal Planner',
                desc: 'Translate broad ambitions into structured scopes with realistic deadlines and category tracking.',
              },
              {
                icon: Compass,
                title: 'Personalized Roadmaps',
                desc: 'Multi-week milestone maps with weekly objectives, curated study resources, and instant regeneration.',
              },
              {
                icon: CalendarCheck2,
                title: 'Daily Execution Dashboard',
                desc: 'Time-of-day blocks with priority labels, time estimates, and one-click rescheduling.',
              },
              {
                icon: Bot,
                title: 'Adaptive AI Mentor',
                desc: 'Contextual coaching grounded in your real progress, overdue tasks, and current streak.',
              },
              {
                icon: BarChart3,
                title: 'Progress Analytics',
                desc: 'Interactive daily completion rates, weekly velocity charts, and goal-by-goal breakdown.',
              },
              {
                icon: Award,
                title: 'Achievement Tracking',
                desc: 'Tasteful milestone and consistency badges earned directly from verified completed work.',
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="group rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-[#F8FAFC]/60 dark:bg-slate-900 p-7 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#4F46E5]/40 hover:bg-white dark:hover:bg-slate-900"
                >
                  <div className="mb-5 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#4F46E5] dark:text-indigo-400 group-hover:bg-[#4F46E5] group-hover:text-white group-hover:border-[#4F46E5] transition-colors">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#111827] dark:text-white mb-2">
                    {feat.title}
                  </h3>
                  <p className="text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
                    {feat.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* F. Product Preview */}
      <section className="mx-auto max-w-7xl px-6 py-20 lg:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="space-y-2 max-w-xl">
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111827] dark:text-white">
              Inside the DOIT Workspace.
            </h2>
            <p className="text-base text-[#64748B] dark:text-slate-400">
              Inspect how your roadmap, daily actions, and AI Mentor connect in one unified view.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Product Preview Views"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 self-start"
          >
            {(
              [
                ['overview', 'Overview'],
                ['roadmap', 'AI Roadmap'],
                ['mentor', 'AI Mentor'],
                ['analytics', 'Analytics'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={activePreviewTab === key}
                onClick={() => setActivePreviewTab(key)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  activePreviewTab === key
                    ? 'bg-white dark:bg-slate-900 text-[#111827] dark:text-white shadow-xs'
                    : 'text-[#64748B] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Realistic Product Frame */}
        <div className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_24px_70px_-30px_rgba(17,24,39,0.18)] overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Mock Sidebar */}
            <aside className="hidden lg:flex lg:col-span-3 flex-col justify-between border-r border-[#E5E7EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 p-6">
              <div className="space-y-6">
                <BrandMark size="sm" />
                <div className="space-y-1 text-sm">
                  {(
                    [
                      ['overview', 'Overview'],
                      ['roadmap', 'Roadmaps'],
                      ['mentor', 'AI Mentor'],
                      ['analytics', 'Progress'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActivePreviewTab(key)}
                      className={`w-full text-left px-3 py-2 rounded-lg font-medium transition-colors ${
                        activePreviewTab === key
                          ? 'bg-[#4F46E5]/10 text-[#4F46E5] dark:text-indigo-400 font-semibold'
                          : 'text-[#64748B] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="pt-4 border-t border-[#E5E7EB] dark:border-slate-800 flex items-center gap-3">
                <img
                  src="/src/assets/images/avatar_user_profile_1796313144143.jpg"
                  alt="Alex Rivera"
                  referrerPolicy="no-referrer"
                  className="h-8 w-8 rounded-full object-cover"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#111827] dark:text-white truncate">
                    Alex Rivera
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">
                    7-day consistency streak
                  </p>
                </div>
              </div>
            </aside>

            {/* Preview Content Canvas */}
            <div className="lg:col-span-9 p-6 sm:p-8 min-h-[360px] flex flex-col justify-between">
              {activePreviewTab === 'overview' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h3 className="font-display text-xl font-bold text-[#111827] dark:text-white">
                        Good morning, Alex!
                      </h3>
                      <p className="text-sm text-[#64748B] dark:text-slate-400">
                        Every small action moves you closer to your goal.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onExploreDemo}
                      className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#111827] dark:bg-white text-white dark:text-[#111827] hover:opacity-90 transition-opacity"
                    >
                      Open Live Workspace
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {[
                      { label: 'Active Goals', value: '3' },
                      { label: 'Tasks Completed', value: '41' },
                      { label: 'Current Consistency', value: '7 days' },
                      { label: 'Overall Progress', value: '68%' },
                    ].map((kpi) => (
                      <div
                        key={kpi.label}
                        className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 p-4"
                      >
                        <p className="text-xs text-[#64748B] dark:text-slate-400">{kpi.label}</p>
                        <p className="mt-1 font-display text-2xl font-bold font-mono tabular-nums text-[#111827] dark:text-white">
                          {kpi.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#111827] dark:text-white">
                        Master Distributed Systems Architecture
                      </span>
                      <span className="text-xs font-mono tabular-nums text-[#4F46E5] dark:text-indigo-400">
                        72% Complete
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full w-[72%] rounded-full bg-[#4F46E5]" />
                    </div>
                    <p className="text-xs text-[#64748B] dark:text-slate-400">
                      Next Action: Implement RequestVote RPC handler with split-vote unit tests
                    </p>
                  </div>
                </div>
              )}

              {activePreviewTab === 'roadmap' && (
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-display text-xl font-bold text-[#111827] dark:text-white">
                        AI Execution Roadmap
                      </h3>
                      <p className="text-sm text-[#64748B] dark:text-slate-400">
                        8-Week structured track · 60 min daily budget
                      </p>
                    </div>
                    <span className="text-xs font-mono tabular-nums font-semibold text-[#16A34A]">
                      2 of 3 Milestones On Track
                    </span>
                  </div>
                  <div className="space-y-3">
                    {[
                      {
                        phase: 'Milestone 01 · Completed',
                        title: 'Storage & Replication Foundations',
                        meta: 'Write-ahead logging, B+ trees, leader-follower labs',
                        done: true,
                      },
                      {
                        phase: 'Milestone 02 · In Progress',
                        title: 'Consensus & Partition Tolerance',
                        meta: 'Raft leader election prototype + deterministic simulation',
                        done: false,
                      },
                      {
                        phase: 'Milestone 03 · Upcoming',
                        title: 'Production Resilience Case Studies',
                        meta: 'Backpressure, circuit breakers, and rate limiting trade-offs',
                        done: false,
                      },
                    ].map((m) => (
                      <div
                        key={m.title}
                        className="flex items-start gap-3.5 rounded-xl border border-[#E5E7EB] dark:border-slate-800 p-4"
                      >
                        <CheckCircle2
                          className={`h-5 w-5 mt-0.5 shrink-0 ${
                            m.done ? 'text-[#16A34A]' : 'text-slate-300 dark:text-slate-700'
                          }`}
                        />
                        <div>
                          <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                            {m.phase}
                          </p>
                          <p className="text-sm font-semibold text-[#111827] dark:text-white mt-0.5">
                            {m.title}
                          </p>
                          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1">
                            {m.meta}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activePreviewTab === 'mentor' && (
                <div className="space-y-5">
                  <div>
                    <h3 className="font-display text-xl font-bold text-[#111827] dark:text-white">
                      Contextual AI Mentor
                    </h3>
                    <p className="text-sm text-[#64748B] dark:text-slate-400">
                      Grounded in your active goals, task completion rate, and schedule.
                    </p>
                  </div>
                  <div className="space-y-3">
                    <div className="ml-auto max-w-md rounded-2xl bg-[#4F46E5] px-4 py-3 text-sm text-white">
                      I am falling behind on my afternoon training because work ran late. What
                      should I adjust?
                    </div>
                    <div className="max-w-xl rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 px-4 py-3 text-sm text-[#111827] dark:text-slate-200 leading-relaxed">
                      Shift today’s 8km run to a crisp 30-minute Zone 2 loop so you protect your
                      consistency streak without cutting into evening recovery. Keep tomorrow’s
                      morning RequestVote RPC block untouched—your completion rate before noon is
                      84%.
                    </div>
                  </div>
                </div>
              )}

              {activePreviewTab === 'analytics' && (
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-display text-xl font-bold text-[#111827] dark:text-white">
                        Progress & Consistency Analytics
                      </h3>
                      <p className="text-sm text-[#64748B] dark:text-slate-400">
                        14-day execution consistency and goal completion velocity
                      </p>
                    </div>
                    <span className="font-mono text-sm font-bold text-[#4F46E5] dark:text-indigo-400 tabular-nums">
                      86% Weekly Completion
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[
                      { name: 'Distributed Systems', pct: 72, color: 'bg-[#4F46E5]' },
                      { name: 'Half Marathon Prep', pct: 58, color: 'bg-[#2563EB]' },
                      { name: 'Emergency Runway', pct: 64, color: 'bg-[#16A34A]' },
                    ].map((g) => (
                      <div
                        key={g.name}
                        className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 p-4 space-y-2.5"
                      >
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="text-[#111827] dark:text-white truncate">{g.name}</span>
                          <span className="font-mono tabular-nums text-[#64748B] dark:text-slate-400">
                            {g.pct}%
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div className={`h-full rounded-full ${g.color}`} style={{ width: `${g.pct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-6 mt-6 border-t border-[#E5E7EB] dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs text-[#64748B] dark:text-slate-400">
                <span>Interactive preview — create your account to build your own roadmap</span>
                <button
                  type="button"
                  onClick={() => onNavigateAuth('signup')}
                  className="font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline"
                >
                  Create Free Account →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* G. Final CTA */}
      <section className="mx-auto max-w-7xl px-6 pb-20 lg:pb-28">
        <div className="rounded-3xl bg-[#111827] dark:bg-slate-900 border border-slate-800 px-8 py-14 sm:px-14 sm:py-16 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="space-y-3 max-w-xl">
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white text-balance">
              Your Next Achievement Starts Here.
            </h2>
            <p className="text-base text-slate-300 leading-relaxed">
              Stop planning forever. Define your goal in two minutes and turn today into measurable
              forward progress.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateAuth('signup')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] px-6 py-3.5 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0"
            >
              Create Your Free Account
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* H. Footer */}
      <footer className="border-t border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-[#E5E7EB] dark:border-slate-800">
            <div className="md:col-span-4 space-y-3">
              <BrandMark size="sm" />
              <p className="text-sm text-[#64748B] dark:text-slate-400 max-w-xs leading-relaxed">
                From Intention to Achievement. Intelligent goal planning, structured daily
                execution, and adaptive AI mentorship.
              </p>
            </div>
            <div className="md:col-span-2 space-y-2.5 text-sm">
              <p className="font-semibold text-[#111827] dark:text-white">Product</p>
              <ul className="space-y-2 text-[#64748B] dark:text-slate-400">
                <li>
                  <a href="#about" className="hover:text-[#111827] dark:hover:text-white">
                    About DOIT
                  </a>
                </li>
                <li>
                  <a href="#features" className="hover:text-[#111827] dark:hover:text-white">
                    Features
                  </a>
                </li>
                <li>
                  <a href="#how-it-works" className="hover:text-[#111827] dark:hover:text-white">
                    How It Works
                  </a>
                </li>
              </ul>
            </div>
            <div className="md:col-span-3 space-y-2.5 text-sm">
              <p className="font-semibold text-[#111827] dark:text-white">Legal & Support</p>
              <ul className="space-y-2 text-[#64748B] dark:text-slate-400">
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalModal('privacy')}
                    className="hover:text-[#111827] dark:hover:text-white"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalModal('terms')}
                    className="hover:text-[#111827] dark:hover:text-white"
                  >
                    Terms of Service
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setContactSent(false);
                      setLegalModal('contact');
                    }}
                    className="hover:text-[#111827] dark:hover:text-white"
                  >
                    Contact
                  </button>
                </li>
              </ul>
            </div>
            <div className="md:col-span-3 space-y-2.5 text-sm">
              <p className="font-semibold text-[#111827] dark:text-white">Connect</p>
              <div className="flex items-center gap-4 text-[#64748B] dark:text-slate-400">
                <a
                  href="https://x.com"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[#111827] dark:hover:text-white transition-colors"
                >
                  X / Twitter
                </a>
                <a
                  href="https://linkedin.com"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[#111827] dark:hover:text-white transition-colors"
                >
                  LinkedIn
                </a>
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[#111827] dark:hover:text-white transition-colors"
                >
                  GitHub
                </a>
              </div>
            </div>
          </div>
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B] dark:text-slate-400">
            <p>© {new Date().getFullYear()} DOIT Productivity Inc. All rights reserved.</p>
            <p>Designed for clarity, consistency, and measurable progress.</p>
          </div>
        </div>
      </footer>

      {/* Legal / Contact Modal */}
      <AnimatePresence>
        {legalModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setLegalModal(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-lg font-bold text-[#111827] dark:text-white">
                  {legalModal === 'privacy'
                    ? 'Privacy Policy'
                    : legalModal === 'terms'
                      ? 'Terms of Service'
                      : 'Contact DOIT'}
                </h3>
                <button
                  type="button"
                  onClick={() => setLegalModal(null)}
                  aria-label="Close modal"
                  className="p-1 text-[#64748B] hover:text-[#111827] dark:hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {legalModal === 'privacy' && (
                <div className="space-y-3 text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
                  <p>
                    DOIT stores your goals, milestones, tasks, and preferences strictly to power
                    your personal execution workspace and contextual AI Mentor sessions.
                  </p>
                  <p>
                    You control whether progress analytics and goal context are shared with the AI
                    Mentor inside Settings → Privacy Controls, and you can permanently delete your
                    account and all associated data at any time.
                  </p>
                </div>
              )}

              {legalModal === 'terms' && (
                <div className="space-y-3 text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
                  <p>
                    DOIT provides AI-assisted goal planning, task scheduling, and productivity
                    tracking tools for personal and professional development.
                  </p>
                  <p>
                    You retain full ownership of all goals, notes, and plans you create. Roadmaps
                    and mentor recommendations are informational guidance intended to support your
                    daily workflow.
                  </p>
                </div>
              )}

              {legalModal === 'contact' && (
                <div>
                  {contactSent ? (
                    <div className="rounded-xl bg-[#16A34A]/10 border border-[#16A34A]/20 p-4 text-sm text-[#16A34A] font-medium">
                      Thank you for reaching out. Our team will respond within one business day.
                    </div>
                  ) : (
                    <form onSubmit={handleContactSubmit} className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#111827] dark:text-slate-200 mb-1.5">
                          Your Email
                        </label>
                        <input
                          type="email"
                          required
                          value={contactEmail}
                          onChange={(e) => setContactEmail(e.target.value)}
                          placeholder="you@company.com"
                          className="w-full rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#111827] dark:text-slate-200 mb-1.5">
                          Message
                        </label>
                        <textarea
                          rows={3}
                          required
                          value={contactMessage}
                          onChange={(e) => setContactMessage(e.target.value)}
                          placeholder="How can we help?"
                          className="w-full rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] py-2.5 text-sm font-semibold text-white transition-colors"
                      >
                        Send Message
                      </button>
                    </form>
                  )}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
