import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Info, Loader2, X } from 'lucide-react';
import { apiRequest } from '../lib/api';

interface PricingSectionProps {
  onStartFree: () => void;
  onNotify?: (type: 'success' | 'error' | 'info', message: string) => void;
}

interface PlanDef {
  id: string;
  name: string;
  audience: string;
  price: string;
  cadence: string;
  statusNote: string;
  ctaLabel: string;
  highlight?: boolean;
  features: string[];
  action: 'signup' | 'waitlist';
}

const PLANS: PlanDef[] = [
  {
    id: 'free',
    name: 'Starter',
    audience: 'Available today for early users',
    price: '₹0',
    cadence: 'free during early access',
    statusNote: 'Live now · No card required',
    ctaLabel: 'Launch Free Workspace',
    highlight: true,
    action: 'signup',
    features: [
      'Unlimited manual goals, milestones, and daily tasks',
      'Morning, afternoon, and evening execution blocks',
      'Interactive progress charts and consistency tracking',
      'AI Roadmaps & AI Mentor within free-tier API quota',
      'Cloud sync, JSON export, and full account deletion anytime',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    audience: 'For final-year students & solo professionals',
    price: '₹199',
    cadence: '/ month (planned)',
    statusNote: 'Not charging yet · Join waitlist',
    ctaLabel: 'Join Pro Waitlist',
    action: 'waitlist',
    features: [
      'Higher monthly AI roadmap and mentor message limits',
      'One-click weekly PDF/CSV progress reports',
      'Priority templates for placements, GATE, and product builds',
      'Multi-device cloud sync across phone and laptop',
      'Direct founder feedback loop & early feature voting',
    ],
  },
  {
    id: 'campus',
    name: 'Campus & Teams',
    audience: 'For college placement cells & study cohorts',
    price: '₹999',
    cadence: '/ month (planned)',
    statusNote: 'Exploratory tier · Feedback welcome',
    ctaLabel: 'Request Cohort Access',
    action: 'waitlist',
    features: [
      'Up to 25 student or team member workspaces',
      'Shared goal templates for 6-week placement sprints',
      'Mentor weekly digest of cohort consistency',
      'Custom onboarding session with the founder',
      'Volume pricing finalized only after pilot feedback',
    ],
  },
];

export const PricingSection: React.FC<PricingSectionProps> = ({
  onStartFree,
  onNotify,
}) => {
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedPlan, setSubmittedPlan] = useState<string | null>(null);

  const openWaitlist = (planName: string) => {
    setSelectedPlan(planName);
    setErrorMsg('');
    setSubmittedPlan(null);
    setMessage(`I would like early access updates for ORVETHA AI ${planName} when it launches.`);
  };

  const handleWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 5) {
      setErrorMsg('Please share a brief note (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest('/api/feedback', {
        method: 'POST',
        body: {
          name: name.trim(),
          email: email.trim(),
          category: 'Waitlist',
          planInterest: selectedPlan || 'Pro',
          rating: 5,
          message: message.trim(),
        },
      });
      setSubmittedPlan(selectedPlan);
      onNotify?.('success', `Added to the ORVETHA AI ${selectedPlan} waitlist.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save your request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="pricing"
      className="border-t border-white/10 bg-[#07070B]"
    >
      <div className="mx-auto max-w-7xl px-6 py-24 lg:py-28 space-y-12">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A855F7]">
            Early Access Pricing
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white text-balance">
            Start Free Today. Scale Only When Ready.
          </h2>
          <p className="text-base text-zinc-400 leading-relaxed">
            Payments are intentionally disabled while ORVETHA AI is tested with early users.
            Future prices below are exploratory ideas in INR, not a commitment or billing contract.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`rounded-2xl border p-7 flex flex-col justify-between gap-6 transition-colors ${
                plan.highlight
                  ? 'border-[#8B5CF6]/60 bg-gradient-to-b from-[#171029] via-[#0C0914] to-[#08070D] shadow-[0_0_50px_-20px_rgba(124,58,237,0.45)]'
                  : 'border-white/10 bg-white/[0.02] hover:border-white/20'
              }`}
            >
              <div className="space-y-5">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-[#C084FC]">
                    {plan.statusNote}
                  </p>
                  <h3 className="font-display text-xl font-bold text-white">
                    {plan.name}
                  </h3>
                  <p className="text-sm text-zinc-400">{plan.audience}</p>
                </div>

                <div className="flex items-baseline gap-2 border-y border-white/10 py-4">
                  <span className="font-display text-4xl font-extrabold font-mono tabular-nums text-white">
                    {plan.price}
                  </span>
                  <span className="text-xs text-zinc-400">{plan.cadence}</span>
                </div>

                <ul className="space-y-2.5 text-sm text-zinc-200">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <Check className="h-4 w-4 text-[#A855F7] mt-0.5 shrink-0" />
                      <span className="leading-snug">{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() =>
                  plan.action === 'signup' ? onStartFree() : openWaitlist(plan.name)
                }
                className={`w-full rounded-xl py-3 px-4 text-sm font-semibold transition-all whitespace-nowrap ${
                  plan.highlight
                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#6366F1] hover:from-[#8B5CF6] hover:to-[#7C3AED] text-white shadow-[0_8px_24px_-8px_rgba(124,58,237,0.75)]'
                    : 'border border-white/15 bg-white/[0.04] hover:bg-white/[0.09] text-white'
                }`}
              >
                {plan.ctaLabel}
              </button>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 flex items-start gap-3.5">
          <Info className="h-5 w-5 text-[#A855F7] shrink-0 mt-0.5" />
          <div className="space-y-1.5 text-sm text-zinc-400 leading-relaxed">
            <p className="font-semibold text-white">
              Transparent note on free-tier infrastructure
            </p>
            <p>
              ORVETHA AI currently operates on free-tier cloud infrastructure. Accounts are secured
              with Firebase Authentication and user data is isolated in Cloud Firestore. Server-side
              AI Roadmap and AI Mentor features use Gemini within provider free-tier rate limits.
            </p>
          </div>
        </div>
      </div>

      {/* Waitlist Modal */}
      <AnimatePresence>
        {selectedPlan && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
            onClick={() => !submitting && setSelectedPlan(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0D0B14] p-6 shadow-2xl text-zinc-100"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-white">
                    {selectedPlan} Early Access
                  </h3>
                  <p className="text-xs text-zinc-400">
                    No payment required — share your interest below.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPlan(null)}
                  aria-label="Close modal"
                  className="p-1 text-zinc-400 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {submittedPlan ? (
                <div className="space-y-4">
                  <div className="rounded-xl border border-[#8B5CF6]/40 bg-[#7C3AED]/15 p-4 text-sm text-[#E9D5FF]">
                    You are on the list for ORVETHA AI {submittedPlan}. Your feedback directly
                    shapes what gets built next.
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedPlan(null)}
                    className="w-full rounded-xl bg-white text-[#050507] py-2.5 text-sm font-semibold hover:bg-zinc-200 transition-colors"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <form onSubmit={handleWaitlistSubmit} className="space-y-4" noValidate>
                  {errorMsg && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-500/40 bg-red-950/40 px-3.5 py-2.5 text-xs text-red-200"
                    >
                      {errorMsg}
                    </div>
                  )}
                  <div>
                    <label
                      htmlFor="wl-name"
                      className="block text-xs font-semibold text-zinc-200 mb-1"
                    >
                      Name
                    </label>
                    <input
                      id="wl-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      className="w-full rounded-lg border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#8B5CF6]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="wl-email"
                      className="block text-xs font-semibold text-zinc-200 mb-1"
                    >
                      Email address
                    </label>
                    <input
                      id="wl-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-lg border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#8B5CF6]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="wl-message"
                      className="block text-xs font-semibold text-zinc-200 mb-1"
                    >
                      What feature would make this worth paying for?
                    </label>
                    <textarea
                      id="wl-message"
                      rows={3}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#8B5CF6]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6366F1] hover:from-[#8B5CF6] hover:to-[#7C3AED] disabled:opacity-60 py-2.5 text-sm font-semibold text-white transition-all"
                  >
                    {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    Save Early Access Request
                  </button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
