import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  CalendarCheck2,
  Check,
  CheckCircle2,
  Compass,
  Layers,
  Loader2,
  Mail,
  Menu,
  ShieldCheck,
  Sparkles,
  Target,
  Workflow,
  X,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { PricingSection } from './PricingSection';
import { apiRequest } from '../lib/api';

interface LandingPageProps {
  onNavigateAuth: (mode: 'login' | 'signup') => void;
  onExploreDemo: () => void;
  onNotify?: (type: 'success' | 'error' | 'info', message: string) => void;
}

const PREVIEW_TASKS_INIT = [
  {
    id: 'p1',
    title: 'Define Core Milestone Scope & Dependencies',
    goal: 'Product Architecture Track',
    minutes: 35,
    priority: 'High',
    done: true,
  },
  {
    id: 'p2',
    title: 'Prototype Structured Prompt Schema',
    goal: 'Product Architecture Track',
    minutes: 45,
    priority: 'High',
    done: false,
  },
  {
    id: 'p3',
    title: 'Review Weekly Execution Consistency',
    goal: 'Founder Learning Sprint',
    minutes: 25,
    priority: 'Medium',
    done: false,
  },
];

const PROJECTS = [
  {
    id: 'workspace',
    status: 'Live Product',
    category: 'Productivity · Cloud Web App',
    title: 'ORVETHA Workspace',
    description:
      'An end-to-end goal planning and daily execution workspace backed by Firebase Authentication and Cloud Firestore. Organizes long-term ambitions into morning, afternoon, and evening actions with real progress analytics.',
    image: '/src/assets/images/orvetha_project_workspace_1798552125004.jpg',
    imageAlt: 'Layered dark smoked-obsidian glass planes with violet edges representing structured planning',
    actionLabel: 'Open Demo Sandbox',
    actionType: 'demo' as const,
  },
  {
    id: 'roadmap-engine',
    status: 'Live Module',
    category: 'Applied AI · Structured Generation',
    title: 'Adaptive Roadmap Engine',
    description:
      'A server-side Gemini workflow that converts any plain-language objective, starting level, daily time budget, and deadline into sequential milestones, weekly objectives, and right-sized tasks.',
    image: '/src/assets/images/orvetha_project_roadmap_1798552126128.jpg',
    imageAlt: 'Intersecting frosted violet glass orbital arcs over a reflective black surface',
    actionLabel: 'Create Roadmap',
    actionType: 'signup' as const,
  },
  {
    id: 'ai-mentor',
    status: 'Live Module',
    category: 'Conversational AI · Contextual Coaching',
    title: 'Contextual AI Mentor',
    description:
      'An intelligent assistant grounded in your live goals, overdue actions, and consistency history. Designed to give concise, realistic schedule adjustments instead of generic motivational text.',
    image: '/src/assets/images/orvetha_project_mentor_1798552126599.jpg',
    imageAlt: 'Matte-black sphere wrapped in luminous purple and indigo filaments',
    actionLabel: 'Try With Google Sign-In',
    actionType: 'signup' as const,
  },
];

type PreviewTab = 'overview' | 'roadmap' | 'mentor' | 'analytics';
type LegalModal = null | 'privacy' | 'terms';

export const LandingPage: React.FC<LandingPageProps> = ({
  onNavigateAuth,
  onExploreDemo,
  onNotify,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [previewTasks, setPreviewTasks] = useState(PREVIEW_TASKS_INIT);
  const [activePreviewTab, setActivePreviewTab] = useState<PreviewTab>('overview');
  const [legalModal, setLegalModal] = useState<LegalModal>(null);

  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactCategory, setContactCategory] = useState<'General' | 'Feature Request' | 'Waitlist'>('General');
  const [contactMessage, setContactMessage] = useState('');
  const [contactError, setContactError] = useState('');
  const [contactSending, setContactSending] = useState(false);
  const [contactSent, setContactSent] = useState(false);

  const togglePreviewTask = (id: string) => {
    setPreviewTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  };

  const completedPreviewCount = previewTasks.filter((t) => t.done).length;
  const previewProgressPct = Math.round(
    60 + (completedPreviewCount / previewTasks.length) * 20
  );

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) {
      setContactError('Please enter a valid email address.');
      return;
    }
    if (contactMessage.trim().length < 5) {
      setContactError('Please write a message of at least 5 characters.');
      return;
    }
    setContactSending(true);
    try {
      await apiRequest('/api/feedback', {
        method: 'POST',
        body: {
          name: contactName.trim(),
          email: contactEmail.trim(),
          category: contactCategory,
          rating: 5,
          message: contactMessage.trim(),
        },
      });
      setContactSent(true);
      setContactName('');
      setContactEmail('');
      setContactMessage('');
      onNotify?.('success', 'Message received. Thank you for contacting ORVETHA AI.');
    } catch (err) {
      setContactError(err instanceof Error ? err.message : 'Unable to send your message right now.');
    } finally {
      setContactSending(false);
    }
  };

  const navLinks = [
    { href: '#solutions', label: 'Solutions' },
    { href: '#products', label: 'Products' },
    { href: '#projects', label: 'Projects' },
    { href: '#about', label: 'About' },
    { href: '#contact', label: 'Contact' },
  ];

  return (
    <div className="min-h-screen bg-[#050507] text-[#F5F3FF] overflow-x-clip">
      {/* 1. Sticky 3-Zone Navigation Header */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#050507]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-6 py-3.5">
          <a href="#home" aria-label="ORVETHA AI Home" className="shrink-0">
            <BrandMark size="md" inverted />
          </a>

          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400"
          >
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateAuth('login')}
              className="px-2.5 py-2 text-sm font-medium text-zinc-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onNavigateAuth('signup')}
              className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-[#7C3AED] to-[#6366F1] hover:from-[#8B5CF6] hover:to-[#7C3AED] rounded-lg transition-all whitespace-nowrap shrink-0 shadow-[0_6px_22px_-6px_rgba(124,58,237,0.7)]"
            >
              Launch App
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center rounded-lg p-2 text-zinc-200 hover:bg-white/10 transition-colors"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden border-t border-white/10 bg-[#08070D] px-6 py-4 space-y-3 overflow-hidden"
            >
              <div className="flex flex-col gap-1 text-sm font-medium">
                {navLinks.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2.5 text-zinc-200 hover:text-white transition-colors"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
              <div className="pt-3 border-t border-white/10 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onNavigateAuth('login');
                  }}
                  className="flex-1 py-2.5 text-sm font-medium border border-white/15 rounded-lg text-white hover:bg-white/5"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onNavigateAuth('signup');
                  }}
                  className="flex-1 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-[#7C3AED] to-[#6366F1] rounded-lg"
                >
                  Launch App
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* 2. Hero Section */}
      <section id="home" className="relative isolate overflow-hidden">
        {/* Subtle violet radial atmosphere */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 right-1/4 h-[520px] w-[620px] rounded-full bg-[#7C3AED]/18 blur-[120px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-32 -left-32 h-[380px] w-[380px] rounded-full bg-[#4F46E5]/15 blur-[110px]"
        />

        <div className="relative mx-auto max-w-7xl px-6 pt-16 pb-20 lg:pt-24 lg:pb-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6 space-y-7 z-10"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C084FC]">
                AI Technology Studio · India
              </p>

              <h1 className="font-display text-[clamp(2.5rem,5vw,4.1rem)] font-extrabold tracking-[-0.035em] leading-[1.06] text-white text-balance">
                Building Intelligent{' '}
                <span className="bg-gradient-to-r from-[#C084FC] via-[#A855F7] to-[#6366F1] bg-clip-text text-transparent">
                  Digital Experiences.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-zinc-400 leading-relaxed max-w-xl">
                ORVETHA AI designs practical, human-centered software powered by modern
                artificial intelligence — turning complex goals, ideas, and daily workflows into
                structured momentum.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigateAuth('signup')}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6366F1] hover:from-[#8B5CF6] hover:to-[#7C3AED] px-6 py-3.5 text-sm font-semibold text-white transition-all shadow-[0_10px_30px_-8px_rgba(124,58,237,0.75)] whitespace-nowrap shrink-0"
                >
                  Launch Workspace
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onExploreDemo}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.03] hover:bg-white/[0.08] px-5 py-3.5 text-sm font-semibold text-zinc-100 transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Demo Sandbox
                </button>
              </div>

              <div className="pt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
                <span>AI Products</span>
                <span aria-hidden="true">·</span>
                <span>Adaptive Planning</span>
                <span aria-hidden="true">·</span>
                <span>Contextual Assistance</span>
                <span aria-hidden="true">·</span>
                <span>Cloud-Synced Workspaces</span>
              </div>
            </motion.div>

            {/* Right Orbital Visual */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6 relative"
            >
              <div className="relative rounded-3xl overflow-hidden border border-white/10 bg-[#050507] shadow-[0_30px_90px_-30px_rgba(124,58,237,0.4)]">
                <img
                  src="/src/assets/images/orvetha_hero_orbital_1798552124152.jpg"
                  alt="Obsidian black and luminous violet orbital sphere representing ORVETHA AI"
                  referrerPolicy="no-referrer"
                  className="w-full aspect-[16/10] sm:aspect-[16/10] object-cover object-right"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#050507]/70 via-transparent to-[#7C3AED]/10"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 3. Company Introduction */}
      <section
        id="about"
        className="border-y border-white/[0.08] bg-[#07070B]"
      >
        <div className="mx-auto max-w-7xl px-6 py-24 lg:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start mb-16">
            <div className="lg:col-span-5 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A855F7]">
                About ORVETHA AI
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white text-balance">
                Practical Intelligence, Designed Around People.
              </h2>
            </div>
            <div className="lg:col-span-7 space-y-4 text-base text-zinc-400 leading-relaxed">
              <p>
                ORVETHA AI is an emerging AI technology venture founded in India with a simple
                focus: build clear, dependable software that applies artificial intelligence to
                real everyday problems — without clutter, hype, or unnecessary complexity.
              </p>
              <p>
                We start small, ship working products into the real world, learn directly from
                early users, and refine every interaction around reliability, privacy, and speed.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-white/10 border border-white/10 rounded-2xl overflow-hidden">
            {[
              {
                num: '01',
                title: 'Clarity Over Complexity',
                detail:
                  'Software should reduce cognitive load. Every workflow we build turns broad intentions into clear, executable steps.',
              },
              {
                num: '02',
                title: 'Grounded AI Engineering',
                detail:
                  'Models are connected to structured user state with server-side key protection, input validation, and graceful fallbacks.',
              },
              {
                num: '03',
                title: 'Built Transparently',
                detail:
                  'We are early-stage and honest about what is live today. No inflated metrics, fabricated reviews, or empty promises.',
              },
            ].map((item) => (
              <div
                key={item.num}
                className="bg-[#08070D] p-8 lg:p-10 space-y-4"
              >
                <span className="font-mono text-xs font-semibold text-[#A855F7] tabular-nums">
                  {item.num}
                </span>
                <h3 className="font-display text-lg font-bold text-white">
                  {item.title}
                </h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4A. AI Solutions (Asymmetric Bento Grid) */}
      <section id="solutions" className="mx-auto max-w-7xl px-6 py-24 lg:py-28">
        <div className="max-w-2xl mb-14 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A855F7]">
            AI Solutions
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white text-balance">
            Capabilities Engineered for Real Execution.
          </h2>
          <p className="text-base text-zinc-400 leading-relaxed">
            Focused capabilities that combine structured software architecture with modern
            generative intelligence.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Card 1 — Wide */}
          <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-gradient-to-br from-[#130E22] via-[#09080F] to-[#07070B] p-8 lg:p-10 flex flex-col justify-between gap-8 hover:border-[#8B5CF6]/40 transition-colors">
            <div className="space-y-4">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#8B5CF6]/30 bg-[#7C3AED]/15 text-[#C084FC]">
                <Compass className="h-5 w-5" />
              </div>
              <h3 className="font-display text-2xl font-bold text-white">
                Adaptive AI Planning Systems
              </h3>
              <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-xl">
                Convert open-ended ambitions into structured milestones, weekly objectives, and
                right-sized daily schedules calibrated around actual time constraints and starting
                experience.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400 border-t border-white/10 pt-5">
              <span>Structured JSON Schemas</span>
              <span aria-hidden="true">·</span>
              <span>Realistic Daily Budgeting</span>
              <span aria-hidden="true">·</span>
              <span>Instant Regeneration</span>
            </div>
          </div>

          {/* Card 2 — Narrow */}
          <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-white/[0.02] p-8 lg:p-10 flex flex-col justify-between gap-8 hover:border-[#8B5CF6]/40 transition-colors">
            <div className="space-y-4">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/[0.05] text-[#A78BFA]">
                <Bot className="h-5 w-5" />
              </div>
              <h3 className="font-display text-xl font-bold text-white">
                Contextual AI Assistants
              </h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Domain-aware conversational interfaces connected securely to user goals, schedules,
                and progress signals — giving grounded recommendations instead of generic replies.
              </p>
            </div>
            <p className="text-xs text-zinc-500 border-t border-white/10 pt-5">
              Privacy-first context controls built in
            </p>
          </div>

          {/* Card 3 — Narrow */}
          <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-white/[0.02] p-8 lg:p-10 flex flex-col justify-between gap-8 hover:border-[#8B5CF6]/40 transition-colors">
            <div className="space-y-4">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/[0.05] text-[#A78BFA]">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="font-display text-xl font-bold text-white">
                Secure Cloud Architecture
              </h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Zero client-side API secrets. Server-side token verification, per-user rate
                limiting, strict Firestore security rules, and full user data export or deletion.
              </p>
            </div>
            <p className="text-xs text-zinc-500 border-t border-white/10 pt-5">
              Firebase Auth · Cloud Firestore · Express API
            </p>
          </div>

          {/* Card 4 — Wide */}
          <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-gradient-to-br from-[#0A0812] via-[#09080F] to-[#130D24] p-8 lg:p-10 flex flex-col justify-between gap-8 hover:border-[#8B5CF6]/40 transition-colors">
            <div className="space-y-4">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#8B5CF6]/30 bg-[#7C3AED]/15 text-[#C084FC]">
                <Workflow className="h-5 w-5" />
              </div>
              <h3 className="font-display text-2xl font-bold text-white">
                Human-Centered Digital Products
              </h3>
              <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-xl">
                End-to-end responsive web applications built for fast iteration — combining refined
                interfaces, real-time cloud persistence, and resilient AI fallbacks designed to
                stay dependable on lean infrastructure.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400 border-t border-white/10 pt-5">
              <span>Responsive Web Design</span>
              <span aria-hidden="true">·</span>
              <span>TypeScript Full-Stack</span>
              <span aria-hidden="true">·</span>
              <span>Free-Tier Ready Engineering</span>
            </div>
          </div>
        </div>
      </section>

      {/* 4B. Digital Products — Flagship Live Product Interactive Preview */}
      <section
        id="products"
        className="border-y border-white/[0.08] bg-[#07070B]"
      >
        <div className="mx-auto max-w-7xl px-6 py-24 lg:py-28 space-y-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A855F7]">
                Digital Products · Flagship Release
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
                ORVETHA Workspace
              </h2>
              <p className="text-base text-zinc-400 leading-relaxed">
                Our first live digital product — an intelligent goal-to-action workspace that
                unifies roadmaps, daily focus blocks, AI mentorship, and progress tracking.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Product Preview Views"
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl border border-white/10 bg-white/[0.03] self-start"
            >
              {(
                [
                  ['overview', 'Overview'],
                  ['roadmap', 'AI Roadmap'],
                  ['mentor', 'AI Mentor'],
                  ['analytics', 'Progress'],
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
                      ? 'bg-[#7C3AED] text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0A0911] shadow-[0_32px_90px_-36px_rgba(124,58,237,0.45)] overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <aside className="hidden lg:flex lg:col-span-3 flex-col justify-between border-r border-white/10 bg-[#06050A] p-6">
                <div className="space-y-6">
                  <BrandMark size="sm" inverted />
                  <div className="space-y-1 text-sm">
                    {(
                      [
                        ['overview', 'Overview', Layers],
                        ['roadmap', 'Roadmaps', Compass],
                        ['mentor', 'AI Mentor', Bot],
                        ['analytics', 'Progress', Target],
                      ] as const
                    ).map(([key, label, Icon]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setActivePreviewTab(key)}
                        className={`w-full flex items-center gap-2.5 text-left px-3 py-2 rounded-lg font-medium transition-colors ${
                          activePreviewTab === key
                            ? 'bg-[#7C3AED]/20 text-[#E9D5FF] font-semibold'
                            : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs text-zinc-500">
                  <span>Interactive Preview</span>
                  <span className="font-mono tabular-nums text-[#C084FC]">
                    {previewProgressPct}%
                  </span>
                </div>
              </aside>

              <div className="lg:col-span-9 p-6 sm:p-8 min-h-[380px] flex flex-col justify-between">
                {activePreviewTab === 'overview' && (
                  <div className="space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h3 className="font-display text-xl font-bold text-white">
                          Today’s Execution Focus
                        </h3>
                        <p className="text-sm text-zinc-400">
                          Toggle tasks below to preview real-time progress calculation.
                        </p>
                      </div>
                      <span className="font-mono text-sm font-semibold tabular-nums text-[#C084FC]">
                        {previewProgressPct}% Overall Progress
                      </span>
                    </div>

                    <div className="rounded-xl border border-white/10 overflow-hidden">
                      <div className="flex items-center justify-between px-4 py-2.5 bg-white/[0.03] border-b border-white/10">
                        <span className="text-xs font-semibold text-zinc-200">
                          Scheduled Actions
                        </span>
                        <span className="text-xs font-mono tabular-nums text-zinc-400">
                          {completedPreviewCount}/{previewTasks.length} completed
                        </span>
                      </div>
                      <div className="divide-y divide-white/[0.08]">
                        {previewTasks.map((task) => (
                          <button
                            key={task.id}
                            type="button"
                            onClick={() => togglePreviewTask(task.id)}
                            className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-white/[0.04] transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className={`h-4 w-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                                  task.done
                                    ? 'bg-[#7C3AED] border-[#7C3AED] text-white'
                                    : 'border-white/25'
                                }`}
                              >
                                {task.done && <Check className="h-3 w-3" />}
                              </span>
                              <span
                                className={`text-sm truncate ${
                                  task.done
                                    ? 'line-through text-zinc-500'
                                    : 'text-zinc-100 font-medium'
                                }`}
                              >
                                {task.title}
                              </span>
                            </div>
                            <span className="text-xs font-mono tabular-nums text-zinc-400 shrink-0">
                              {task.minutes}m · {task.priority}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#8B5CF6]/25 bg-[#7C3AED]/[0.08] px-4 py-3.5 flex items-start gap-3">
                      <Sparkles className="h-4 w-4 text-[#C084FC] mt-0.5 shrink-0" />
                      <p className="text-xs text-zinc-300 leading-relaxed">
                        <span className="font-semibold text-white">Sample Mentor Insight:</span>{' '}
                        Prioritize your high-impact morning block first before moving to lower-effort
                        review tasks later in the day.
                      </p>
                    </div>
                  </div>
                )}

                {activePreviewTab === 'roadmap' && (
                  <div className="space-y-5">
                    <div>
                      <h3 className="font-display text-xl font-bold text-white">
                        Adaptive Execution Roadmap
                      </h3>
                      <p className="text-sm text-zinc-400">
                        Structured milestones paired with weekly objectives and daily actions.
                      </p>
                    </div>
                    <div className="space-y-3">
                      {[
                        {
                          phase: 'Milestone 01 · Completed',
                          title: 'Clarify Goal Scope & Baseline',
                          meta: 'Define starting point, realistic daily minutes, and target date',
                          done: true,
                        },
                        {
                          phase: 'Milestone 02 · In Progress',
                          title: 'Build Daily Execution Rhythm',
                          meta: 'Complete focused Morning, Afternoon, and Evening task blocks',
                          done: false,
                        },
                        {
                          phase: 'Milestone 03 · Upcoming',
                          title: 'Review Outcomes & Adapt Plan',
                          meta: 'Track consistency trends and refine upcoming milestones with AI',
                          done: false,
                        },
                      ].map((m) => (
                        <div
                          key={m.title}
                          className="flex items-start gap-3.5 rounded-xl border border-white/10 bg-white/[0.02] p-4"
                        >
                          <CheckCircle2
                            className={`h-5 w-5 mt-0.5 shrink-0 ${
                              m.done ? 'text-[#A855F7]' : 'text-zinc-600'
                            }`}
                          />
                          <div>
                            <p className="text-xs font-medium text-zinc-400">{m.phase}</p>
                            <p className="text-sm font-semibold text-white mt-0.5">{m.title}</p>
                            <p className="text-xs text-zinc-400 mt-1">{m.meta}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activePreviewTab === 'mentor' && (
                  <div className="space-y-5">
                    <div>
                      <h3 className="font-display text-xl font-bold text-white">
                        Contextual AI Mentor
                      </h3>
                      <p className="text-sm text-zinc-400">
                        Grounded directly in your real workspace goals and daily progress.
                      </p>
                    </div>
                    <div className="space-y-3">
                      <div className="ml-auto max-w-md rounded-2xl bg-gradient-to-r from-[#7C3AED] to-[#6366F1] px-4 py-3 text-sm text-white">
                        I have less time available today. How should I adjust my scheduled tasks?
                      </div>
                      <div className="max-w-xl rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3.5 text-sm text-zinc-200 leading-relaxed">
                        Keep one high-priority task for today to protect momentum and shift the
                        remaining lower-priority items to tomorrow. Consistency beats overloading a
                        compressed schedule.
                      </div>
                    </div>
                  </div>
                )}

                {activePreviewTab === 'analytics' && (
                  <div className="space-y-5">
                    <div>
                      <h3 className="font-display text-xl font-bold text-white">
                        Progress & Consistency Analytics
                      </h3>
                      <p className="text-sm text-zinc-400">
                        Visual breakdown of milestone completion, focus time, and daily streaks.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {[
                        { name: 'Goal Progress', pct: previewProgressPct, bar: 'from-[#7C3AED] to-[#A855F7]' },
                        { name: 'Weekly Rhythm', pct: 74, bar: 'from-[#6366F1] to-[#8B5CF6]' },
                        { name: 'Milestone Track', pct: 66, bar: 'from-[#9333EA] to-[#6366F1]' },
                      ].map((g) => (
                        <div
                          key={g.name}
                          className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-2.5"
                        >
                          <div className="flex items-center justify-between text-xs font-semibold">
                            <span className="text-white truncate">{g.name}</span>
                            <span className="font-mono tabular-nums text-[#C084FC]">
                              {g.pct}%
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                            <div
                              className={`h-full rounded-full bg-gradient-to-r ${g.bar} transition-all duration-300`}
                              style={{ width: `${g.pct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-6 mt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-400">
                  <span className="flex items-center gap-2">
                    <CalendarCheck2 className="h-3.5 w-3.5 text-[#A855F7]" />
                    Interactive sample view — launch the live workspace to save your real goals
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigateAuth('signup')}
                    className="font-semibold text-[#C084FC] hover:text-white transition-colors"
                  >
                    Sign in with Google →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. AI Projects Showcase (Strictly Real Built Work) */}
      <section id="projects" className="mx-auto max-w-7xl px-6 py-24 lg:py-28 space-y-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A855F7]">
              AI Projects Showcase
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white text-balance">
              What We Have Built So Far.
            </h2>
            <p className="text-base text-zinc-400 leading-relaxed">
              Every project listed below is real, live, and testable directly inside this
              application — no mockups or external client claims.
            </p>
          </div>
          <p className="text-xs text-zinc-500 whitespace-nowrap">
            3 Active Modules · Early Access
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PROJECTS.map((project) => (
            <article
              key={project.id}
              className="group rounded-2xl border border-white/10 bg-[#09080F] overflow-hidden flex flex-col justify-between hover:border-[#8B5CF6]/45 transition-colors"
            >
              <div>
                <div className="relative overflow-hidden bg-black aspect-[4/3]">
                  <img
                    src={project.image}
                    alt={project.imageAlt}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09080F] via-transparent to-transparent"
                  />
                </div>
                <div className="p-6 space-y-3">
                  <div className="flex items-center gap-2 text-xs text-zinc-400">
                    <span className="text-[#C084FC] font-medium">{project.status}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{project.category}</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-white">
                    {project.title}
                  </h3>
                  <p className="text-sm text-zinc-400 leading-relaxed">
                    {project.description}
                  </p>
                </div>
              </div>

              <div className="px-6 pb-6 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    project.actionType === 'demo' ? onExploreDemo() : onNavigateAuth('signup')
                  }
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#C084FC] hover:text-white transition-colors"
                >
                  {project.actionLabel}
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
        </div>

        {/* Honest Upcoming Focus */}
        <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-400">
              In Exploration
            </p>
            <p className="text-sm sm:text-base text-zinc-200">
              Future concepts under research include collaborative study cohorts, exportable weekly
              briefings, and lightweight workflow automation templates.
            </p>
          </div>
          <a
            href="#contact"
            className="text-sm font-semibold text-[#C084FC] hover:text-white whitespace-nowrap shrink-0 transition-colors"
          >
            Suggest an idea →
          </a>
        </div>
      </section>

      {/* Early Access Pricing */}
      <PricingSection
        onStartFree={() => onNavigateAuth('signup')}
        onNotify={onNotify}
      />

      {/* 6. Contact Section (Wired to Firestore /feedback) */}
      <section
        id="contact"
        className="border-t border-white/[0.08] bg-[#050507]"
      >
        <div className="mx-auto max-w-7xl px-6 py-24 lg:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A855F7]">
                Contact
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white text-balance">
                Build, Collaborate, or Share Feedback.
              </h2>
              <p className="text-base text-zinc-400 leading-relaxed">
                Whether you are testing ORVETHA Workspace, interested in early-access
                collaboration, or want to suggest what we should build next, send a note directly
                through this form.
              </p>
              <div className="pt-2 space-y-3 text-sm text-zinc-300 border-t border-white/10">
                <div className="flex items-center gap-3 pt-4">
                  <Mail className="h-4 w-4 text-[#A855F7] shrink-0" />
                  <span>Messages are stored securely in our Cloud Firestore inbox.</span>
                </div>
                <p className="text-xs text-zinc-500">
                  Independent early-stage AI startup · India
                </p>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-white/10 bg-[#0A0911] p-6 sm:p-8">
                {contactSent ? (
                  <div className="space-y-4 py-6">
                    <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#7C3AED]/20 text-[#C084FC]">
                      <CheckCircle2 className="h-5 w-5" />
                    </div>
                    <h3 className="font-display text-xl font-bold text-white">
                      Thank you for reaching out.
                    </h3>
                    <p className="text-sm text-zinc-400 leading-relaxed">
                      Your message has been saved to our feedback inbox. We appreciate every piece
                      of input while building ORVETHA AI.
                    </p>
                    <button
                      type="button"
                      onClick={() => setContactSent(false)}
                      className="rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.09] px-5 py-2.5 text-sm font-semibold text-white transition-colors"
                    >
                      Send Another Message
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit} className="space-y-5" noValidate>
                    {contactError && (
                      <div
                        role="alert"
                        className="rounded-xl border border-red-500/40 bg-red-950/40 px-4 py-3 text-xs text-red-200"
                      >
                        {contactError}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="contact-name"
                          className="block text-xs font-semibold text-zinc-200 mb-1.5"
                        >
                          Name (optional)
                        </label>
                        <input
                          id="contact-name"
                          type="text"
                          value={contactName}
                          onChange={(e) => setContactName(e.target.value)}
                          placeholder="Your name"
                          className="w-full rounded-xl border border-white/15 bg-black/50 px-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#8B5CF6]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="contact-email"
                          className="block text-xs font-semibold text-zinc-200 mb-1.5"
                        >
                          Email Address
                        </label>
                        <input
                          id="contact-email"
                          type="email"
                          required
                          value={contactEmail}
                          onChange={(e) => setContactEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="w-full rounded-xl border border-white/15 bg-black/50 px-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#8B5CF6]"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="contact-category"
                        className="block text-xs font-semibold text-zinc-200 mb-1.5"
                      >
                        Topic
                      </label>
                      <select
                        id="contact-category"
                        value={contactCategory}
                        onChange={(e) =>
                          setContactCategory(
                            e.target.value as 'General' | 'Feature Request' | 'Waitlist'
                          )
                        }
                        className="w-full rounded-xl border border-white/15 bg-[#0A0911] px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#8B5CF6]"
                      >
                        <option value="General">General Inquiry / Collaboration</option>
                        <option value="Feature Request">Product Feedback / Feature Idea</option>
                        <option value="Waitlist">Early Access Waitlist</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="contact-message"
                        className="block text-xs font-semibold text-zinc-200 mb-1.5"
                      >
                        Message
                      </label>
                      <textarea
                        id="contact-message"
                        rows={4}
                        required
                        value={contactMessage}
                        onChange={(e) => setContactMessage(e.target.value)}
                        placeholder="Tell us what you are building, exploring, or testing..."
                        className="w-full rounded-xl border border-white/15 bg-black/50 px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#8B5CF6]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={contactSending}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6366F1] hover:from-[#8B5CF6] hover:to-[#7C3AED] disabled:opacity-60 px-6 py-3 text-sm font-semibold text-white transition-all shadow-[0_8px_24px_-8px_rgba(124,58,237,0.7)]"
                    >
                      {contactSending && <Loader2 className="h-4 w-4 animate-spin" />}
                      Send Message
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Professional Footer */}
      <footer className="border-t border-white/[0.08] bg-[#040406]">
        <div className="mx-auto max-w-7xl px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-white/[0.08]">
            <div className="md:col-span-5 space-y-3">
              <BrandMark size="sm" inverted />
              <p className="text-sm text-zinc-400 max-w-sm leading-relaxed">
                Building Intelligent Digital Experiences. Independent AI software studio focused on
                clarity, reliability, and practical everyday tools.
              </p>
            </div>

            <div className="md:col-span-2 space-y-3 text-sm">
              <p className="font-semibold text-white">Company</p>
              <ul className="space-y-2 text-zinc-400">
                <li>
                  <a href="#about" className="hover:text-white transition-colors">
                    About
                  </a>
                </li>
                <li>
                  <a href="#solutions" className="hover:text-white transition-colors">
                    Solutions
                  </a>
                </li>
                <li>
                  <a href="#projects" className="hover:text-white transition-colors">
                    Projects
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-3 text-sm">
              <p className="font-semibold text-white">Product</p>
              <ul className="space-y-2 text-zinc-400">
                <li>
                  <a href="#products" className="hover:text-white transition-colors">
                    ORVETHA Workspace
                  </a>
                </li>
                <li>
                  <a href="#pricing" className="hover:text-white transition-colors">
                    Early Access
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onExploreDemo}
                    className="hover:text-white transition-colors"
                  >
                    Demo Sandbox
                  </button>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-3 text-sm">
              <p className="font-semibold text-white">Connect & Legal</p>
              <ul className="space-y-2 text-zinc-400">
                <li>
                  <a href="#contact" className="hover:text-white transition-colors">
                    Contact Form
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalModal('privacy')}
                    className="hover:text-white transition-colors"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalModal('terms')}
                    className="hover:text-white transition-colors"
                  >
                    Terms of Service
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-zinc-500">
            <p>© {new Date().getFullYear()} ORVETHA AI. All rights reserved.</p>
            <p>Early-access web platform · No payment collection active</p>
          </div>
        </div>
      </footer>

      {/* Legal Modals */}
      <AnimatePresence>
        {legalModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
            onClick={() => setLegalModal(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#0D0B14] p-6 shadow-2xl space-y-4 text-zinc-300"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-white">
                  {legalModal === 'privacy' ? 'Privacy Policy (Early Access)' : 'Terms of Service (Early Access)'}
                </h3>
                <button
                  type="button"
                  onClick={() => setLegalModal(null)}
                  aria-label="Close modal"
                  className="p-1 text-zinc-400 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {legalModal === 'privacy' ? (
                <div className="space-y-3 text-sm leading-relaxed text-zinc-400">
                  <p>
                    ORVETHA AI uses Google Sign-In via Firebase Authentication. Your goals,
                    roadmaps, tasks, and coaching messages are stored privately under your account
                    ID in Cloud Firestore.
                  </p>
                  <p>
                    You can control AI Mentor context sharing, export your workspace JSON, or
                    permanently delete your account and stored data anytime inside Settings.
                  </p>
                  <p className="text-xs text-zinc-500">
                    Draft notice for early access testing; not formal legal counsel.
                  </p>
                </div>
              ) : (
                <div className="space-y-3 text-sm leading-relaxed text-zinc-400">
                  <p>
                    ORVETHA AI is provided free during early access without warranties or billing.
                    AI-generated roadmaps and mentor replies are informational planning aids and
                    should be reviewed with your own judgment.
                  </p>
                  <p>
                    Please avoid submitting sensitive personal, financial, or confidential
                    third-party information into AI prompts or public contact notes.
                  </p>
                  <p className="text-xs text-zinc-500">
                    Draft notice for early access testing; not formal legal counsel.
                  </p>
                </div>
              )}
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setLegalModal(null)}
                  className="rounded-lg bg-white text-[#050507] px-4 py-2 text-xs font-semibold hover:bg-zinc-200 transition-colors"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
