import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Loader2,
  MessageSquare,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { apiRequest, formatShortDate } from '../lib/api';
import type { FeedbackCategory, WorkspaceData } from '../types';

interface LaunchPlaybookPageProps {
  token: string;
  workspace: WorkspaceData;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

interface FeedbackSummaryResponse {
  totalCount: number;
  waitlistCount: number;
  avgRating: number;
  myEntries: Array<{
    id: string;
    name: string;
    category: FeedbackCategory;
    planInterest?: string;
    rating: number;
    message: string;
    createdAt: string;
  }>;
}

const CHECKLIST_STORAGE_KEY = 'doit_founder_launch_checklist_v1';

const LAUNCH_CHECKLIST: Array<{ id: string; step: string; detail: string; cost: string }> = [
  {
    id: 'c1',
    step: 'Test with your own real goal for 3 days',
    detail:
      'Add your placement prep or final-year project inside ORVETHA AI. Fix any confusing button or bug you hit before inviting anyone else.',
    cost: '₹0',
  },
  {
    id: 'c2',
    step: 'Check brand name availability before spending money',
    detail:
      'Search IP India trademarks, MCA company name search, and domain availability for "ORVETHA AI" before registering a company later.',
    cost: '₹0',
  },
  {
    id: 'c3',
    step: 'Push code to a private/public GitHub repository',
    detail:
      'Verify `.env` and `.data/` are inside `.gitignore` so secrets and user records are never uploaded to GitHub.',
    cost: '₹0',
  },
  {
    id: 'c4',
    step: 'Invite 3 classmates personally (in person or DM)',
    detail:
      'Sit with them for 5 minutes while they try ORVETHA AI. Watch where they get stuck without explaining—that gives better insights than any survey.',
    cost: '₹0',
  },
  {
    id: 'c5',
    step: 'Share in 2 Indian college WhatsApp / Telegram groups',
    detail:
      'Post a short honest message: "I built a free goal-to-daily-plan app for placement prep. Looking for 10 testers to tell me what to fix."',
    cost: '₹0',
  },
  {
    id: 'c6',
    step: 'Post one "Build in Public" update on LinkedIn / X',
    detail:
      'Share 1 screenshot of the workspace, what problem you are solving as a final-year CS student, and invite feedback.',
    cost: '₹0',
  },
  {
    id: 'c7',
    step: 'Collect 5 feedback notes and ship 2 improvements',
    detail:
      'Use the Feedback Form below to track bugs and feature requests. Fix the top pain point and tell users "I shipped what you asked for."',
    cost: '₹0',
  },
  {
    id: 'c8',
    step: 'Only add payments & register after repeat usage',
    detail:
      'Wait until users come back for multiple weeks and say they want Pro features before setting up Razorpay, GST, or company registration.',
    cost: 'Later',
  },
];

const BRAND_SWATCHES = [
  { name: 'Obsidian Void', hex: '#050507' },
  { name: 'Deep Surface', hex: '#0D0B14' },
  { name: 'Primary Violet', hex: '#7C3AED' },
  { name: 'Luminous Purple', hex: '#A855F7' },
  { name: 'Electric Indigo', hex: '#6366F1' },
];

export const LaunchPlaybookPage: React.FC<LaunchPlaybookPageProps> = ({
  token,
  workspace,
  onNotify,
}) => {
  const [checked, setChecked] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : { c1: true };
    } catch {
      return { c1: true };
    }
  });

  const [fbCategory, setFbCategory] = useState<FeedbackCategory>('General');
  const [fbRating, setFbRating] = useState(5);
  const [fbMessage, setFbMessage] = useState('');
  const [submittingFb, setSubmittingFb] = useState(false);
  const [summary, setSummary] = useState<FeedbackSummaryResponse | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(true);

  const toggleItem = (id: string) => {
    setChecked((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const fetchSummary = async () => {
    setLoadingSummary(true);
    try {
      const data = await apiRequest<FeedbackSummaryResponse>('/api/feedback/summary', { token });
      setSummary(data);
    } catch {
      // ignore quietly on first load
    } finally {
      setLoadingSummary(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, [token]);

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fbMessage.trim().length < 5) {
      onNotify('error', 'Please enter at least 5 characters of feedback.');
      return;
    }
    setSubmittingFb(true);
    try {
      await apiRequest('/api/feedback', {
        method: 'POST',
        token,
        body: {
          name: workspace.user.name,
          email: workspace.user.email,
          category: fbCategory,
          rating: fbRating,
          message: fbMessage.trim(),
        },
      });
      setFbMessage('');
      onNotify('success', 'Feedback saved. Thank you for helping improve ORVETHA AI!');
      fetchSummary();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not save feedback.');
    } finally {
      setSubmittingFb(false);
    }
  };

  const doneCount = LAUNCH_CHECKLIST.filter((i) => checked[i.id]).length;
  const pct = Math.round((doneCount / LAUNCH_CHECKLIST.length) * 100);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#4F46E5] dark:text-indigo-400">
            Solo Founder Playbook · India · ₹0 Launch Budget
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827] dark:text-white">
            ORVETHA AI Startup Launch Guide
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400 max-w-2xl">
            A practical, step-by-step plan to position ORVETHA AI, reach your first 10 real users
            without ads, collect feedback, and publish safely on free tiers.
          </p>
        </div>

        <div className="w-full md:w-64 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-[#64748B] dark:text-slate-400">Launch Checklist</span>
            <span className="font-mono tabular-nums text-[#16A34A]">
              {doneCount}/{LAUNCH_CHECKLIST.length} done ({pct}%)
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#16A34A] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Positioning + Brand Identity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-[#111827] dark:text-white">
            Sharp Positioning (Who You Serve First)
          </h2>
          <p className="text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
            Trying to sell to "everyone" makes a new startup invisible. For your first 30 days in
            India, position ORVETHA AI sharply around three high-intent groups you can reach for ₹0:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
            {[
              {
                group: 'Final-Year Students',
                pain: '6–12 week placement, DSA, or GATE prep plans fall apart after week 1.',
                wedge: 'Turn syllabus into daily 45-min blocks.',
              },
              {
                group: 'Job Seekers',
                pain: 'Sending resumes daily without structured portfolio or interview progress.',
                wedge: 'Daily Morning/Afternoon execution streak.',
              },
              {
                group: 'Solo Builders',
                pain: 'Over-planning features instead of shipping version 1.',
                wedge: 'AI Roadmap + weekly milestone focus.',
              },
            ].map((item) => (
              <div
                key={item.group}
                className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 p-4 space-y-2"
              >
                <p className="text-xs font-bold text-[#111827] dark:text-white">{item.group}</p>
                <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
                  {item.pain}
                </p>
                <p className="text-xs font-medium text-[#4F46E5] dark:text-indigo-400">
                  {item.wedge}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#111827] dark:text-white">
              Brand Identity Concept
            </h2>
            <BrandMark size="sm" />
          </div>
          <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
            Black-and-purple orbital emblem paired with Manrope (display) and Plus Jakarta Sans
            (body) for a sharp, futuristic AI technology identity.
          </p>
          <div className="grid grid-cols-5 gap-2">
            {BRAND_SWATCHES.map((s) => (
              <div key={s.hex} className="space-y-1">
                <div
                  className="h-9 rounded-lg border border-[#E5E7EB] dark:border-slate-700"
                  style={{ backgroundColor: s.hex }}
                  title={`${s.name} ${s.hex}`}
                />
                <p className="text-[10px] font-mono text-[#64748B] dark:text-slate-400 truncate">
                  {s.hex}
                </p>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-3 text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
            <strong>Legal check reminder:</strong> &ldquo;ORVETHA AI&rdquo; is a working brand name,
            not claimed to be legally registered yet. Before registering a company or buying
            domains, check IP India trademarks and MCA name availability.
          </div>
        </section>
      </div>

      {/* First 10 Users Checklist */}
      <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E5E7EB] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#111827] dark:text-white">
              Get Your First 10 Users (₹0 Budget Checklist)
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              Your progress saves automatically in this browser.
            </p>
          </div>
          <span className="text-xs font-mono font-semibold text-[#16A34A]">
            Total cost: ₹0
          </span>
        </div>

        <div className="divide-y divide-[#E5E7EB] dark:divide-slate-800">
          {LAUNCH_CHECKLIST.map((item, idx) => {
            const done = Boolean(checked[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleItem(item.id)}
                className="w-full text-left px-6 py-4 flex items-start gap-3.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
              >
                <span
                  className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                    done
                      ? 'bg-[#16A34A] border-[#16A34A] text-white'
                      : 'border-slate-300 dark:border-slate-600'
                  }`}
                >
                  {done && <Check className="h-3.5 w-3.5" />}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`text-sm font-semibold ${
                        done
                          ? 'line-through text-[#64748B] dark:text-slate-500'
                          : 'text-[#111827] dark:text-white'
                      }`}
                    >
                      0{idx + 1}. {item.step}
                    </span>
                    <span className="text-xs font-mono text-[#64748B] dark:text-slate-400 shrink-0">
                      {item.cost}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1 leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Feedback Collection + Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-[#4F46E5] dark:text-indigo-400" />
            <h2 className="font-display text-base font-bold text-[#111827] dark:text-white">
              Submit Product Feedback
            </h2>
          </div>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Stored directly in your ORVETHA AI Cloud Firestore feedback collection.
          </p>

          <form onSubmit={handleFeedbackSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Type</label>
                <select
                  value={fbCategory}
                  onChange={(e) => setFbCategory(e.target.value as FeedbackCategory)}
                  className="w-full rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 px-3 py-2 text-sm"
                >
                  <option value="General">General</option>
                  <option value="Feature Request">Feature Request</option>
                  <option value="Bug Report">Bug Report</option>
                  <option value="Waitlist">Waitlist Interest</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Experience Rating</label>
                <div className="flex items-center gap-1 pt-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setFbRating(n)}
                      aria-label={`Rate ${n} out of 5`}
                      className="p-1"
                    >
                      <Star
                        className={`h-5 w-5 ${
                          n <= fbRating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300 dark:text-slate-700'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Your feedback</label>
              <textarea
                rows={3}
                value={fbMessage}
                onChange={(e) => setFbMessage(e.target.value)}
                placeholder="What worked well? What felt confusing or missing?"
                className="w-full rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 px-3.5 py-2.5 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submittingFb}
              className="inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-60 px-5 py-2.5 text-xs font-semibold text-white transition-colors"
            >
              {submittingFb && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save Feedback
            </button>
          </form>
        </section>

        <section className="lg:col-span-6 rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-[#111827] dark:text-white">
            Feedback & Waitlist Summary
          </h2>
          {loadingSummary ? (
            <p className="text-xs text-[#64748B]">Loading summary...</p>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E5E7EB] dark:border-slate-800 p-3">
                  <p className="text-[11px] text-[#64748B]">Total Notes</p>
                  <p className="font-mono text-xl font-bold tabular-nums text-[#111827] dark:text-white mt-0.5">
                    {summary?.totalCount ?? 0}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E5E7EB] dark:border-slate-800 p-3">
                  <p className="text-[11px] text-[#64748B]">Waitlist</p>
                  <p className="font-mono text-xl font-bold tabular-nums text-[#4F46E5] dark:text-indigo-400 mt-0.5">
                    {summary?.waitlistCount ?? 0}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E5E7EB] dark:border-slate-800 p-3">
                  <p className="text-[11px] text-[#64748B]">Avg Rating</p>
                  <p className="font-mono text-xl font-bold tabular-nums text-[#16A34A] mt-0.5">
                    {summary?.avgRating ? `${summary.avgRating}/5` : '—'}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1">
                {!summary || summary.myEntries.length === 0 ? (
                  <p className="text-xs text-[#64748B] py-4">
                    Your submitted feedback and waitlist notes will appear here.
                  </p>
                ) : (
                  summary.myEntries.map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 p-3 space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2 text-[#64748B]">
                        <span className="font-semibold text-[#111827] dark:text-white">
                          {entry.category}
                          {entry.planInterest ? ` · ${entry.planInterest}` : ''}
                        </span>
                        <span className="font-mono tabular-nums">
                          {entry.rating}/5 · {formatShortDate(entry.createdAt.slice(0, 10))}
                        </span>
                      </div>
                      <p className="text-[#64748B] dark:text-slate-300 leading-relaxed">
                        {entry.message}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </section>
      </div>

      {/* Free Deployment & Security Quick Reference */}
      <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
          <h2 className="font-display text-base font-bold text-[#111827] dark:text-white">
            Safe Free-Tier Launch & Security Checklist
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
          <div className="space-y-1.5">
            <p className="font-semibold text-[#111827] dark:text-white flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" />
              Publish & Host Free
            </p>
            <p>
              Use AI Studio Publish to share a live link instantly, or push to GitHub and deploy the
              Node/Express app on a free tier (such as Render Web Service free tier). Free servers
              may sleep after inactivity and reset local disk files on restart.
            </p>
          </div>
          <div className="space-y-1.5">
            <p className="font-semibold text-[#111827] dark:text-white flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" />
              Protect Keys & Data
            </p>
            <p>
              Keep <code>GEMINI_API_KEY</code> and <code>SESSION_SECRET</code> only inside server
              environment variables (never in React code). Passwords are salted and hashed with{' '}
              <code>scrypt</code> on the server, and session tokens stay in memory.
            </p>
          </div>
          <div className="space-y-1.5">
            <p className="font-semibold text-[#111827] dark:text-white flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" />
              When to Upgrade
            </p>
            <p>
              Before taking real customer payments, move storage from the local JSON file to a
              hosted database (Firestore or PostgreSQL), configure a custom domain, add privacy/terms
              reviewed for India (DPDP Act basics), and integrate UPI/cards cleanly.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
