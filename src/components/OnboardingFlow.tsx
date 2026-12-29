import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, Loader2, Sparkles } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { apiRequest } from '../lib/api';
import { GOAL_CATEGORIES, type GoalCategory, type WorkspaceData } from '../types';

interface OnboardingFlowProps {
  token: string;
  userName: string;
  onComplete: (workspace: WorkspaceData) => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

const STARTER_EXAMPLES: Array<{ title: string; category: GoalCategory }> = [
  { title: 'Master Full-Stack TypeScript & System Design', category: 'Career' },
  { title: 'Run My First Half Marathon Under 2 Hours', category: 'Health and Fitness' },
  { title: 'Launch a Profitable Micro-SaaS Product', category: 'Business' },
  { title: 'Build a 6-Month Emergency Savings Runway', category: 'Financial Goals' },
];

const STARTING_LEVELS = [
  { label: 'Complete Beginner', desc: 'Starting from scratch with no prior routine.' },
  { label: 'Early Momentum', desc: 'Tried a few times, need structure and consistency.' },
  { label: 'Intermediate', desc: 'Solid foundation, ready for higher-leverage execution.' },
  { label: 'Experienced', desc: 'Looking to optimize speed, depth, and accountability.' },
];

function addDaysToToday(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  token,
  userName,
  onComplete,
  onNotify,
}) => {
  const [step, setStep] = useState(1);
  const [goalTitle, setGoalTitle] = useState('');
  const [category, setCategory] = useState<GoalCategory>('Career');
  const [startingPoint, setStartingPoint] = useState('Early Momentum');
  const [startingNotes, setStartingNotes] = useState('');
  const [dailyMinutes, setDailyMinutes] = useState(45);
  const [deadline, setDeadline] = useState(addDaysToToday(45));
  const [loadingAI, setLoadingAI] = useState(false);
  const [loadingManual, setLoadingManual] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const canProceed = () => {
    if (step === 1) return goalTitle.trim().length >= 3;
    if (step === 2) return startingPoint.trim().length > 0;
    if (step === 3) return dailyMinutes >= 15;
    if (step === 4) return Boolean(deadline);
    return true;
  };

  const handleNext = () => {
    setErrorMsg('');
    if (!canProceed()) {
      setErrorMsg('Please provide a clear goal title (at least 3 characters).');
      return;
    }
    setStep((s) => Math.min(5, s + 1));
  };

  const handleBack = () => {
    setErrorMsg('');
    setStep((s) => Math.max(1, s - 1));
  };

  const handleGenerateAIRoadmap = async () => {
    setErrorMsg('');
    setLoadingAI(true);
    try {
      const combinedStart = startingNotes.trim()
        ? `${startingPoint}: ${startingNotes.trim()}`
        : startingPoint;
      const res = await apiRequest<{ workspace: WorkspaceData }>('/api/ai/roadmap', {
        method: 'POST',
        token,
        body: {
          goalTitle: goalTitle.trim(),
          category,
          startingPoint: combinedStart,
          dailyMinutes,
          deadline,
        },
      });
      onNotify('success', 'Your personalized AI roadmap is ready.');
      onComplete(res.workspace);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to generate AI roadmap.');
    } finally {
      setLoadingAI(false);
    }
  };

  const handleManualCreate = async () => {
    setErrorMsg('');
    setLoadingManual(true);
    try {
      const combinedStart = startingNotes.trim()
        ? `${startingPoint}: ${startingNotes.trim()}`
        : startingPoint;
      const res = await apiRequest<{ workspace: WorkspaceData }>('/api/goals', {
        method: 'POST',
        token,
        body: {
          title: goalTitle.trim(),
          category,
          startingPoint: combinedStart,
          dailyMinutes,
          deadline,
        },
      });
      onNotify('success', 'Goal saved to your ORVETHA AI workspace.');
      onComplete(res.workspace);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save goal.');
    } finally {
      setLoadingManual(false);
    }
  };

  const handleSkipOnboarding = async () => {
    setLoadingManual(true);
    try {
      const res = await apiRequest<{ workspace: WorkspaceData }>('/api/onboarding/complete', {
        method: 'POST',
        token,
        body: { startingLevel: startingPoint, dailyMinutes },
      });
      onComplete(res.workspace);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to enter dashboard.');
    } finally {
      setLoadingManual(false);
    }
  };

  const progressPercent = (step / 5) * 100;

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B0F19] flex flex-col">
      {/* Header */}
      <header className="border-b border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-950 px-6 py-4">
        <div className="mx-auto max-w-3xl flex items-center justify-between gap-4">
          <BrandMark size="sm" />
          <div className="flex items-center gap-4">
            <span className="text-xs font-mono tabular-nums text-[#64748B] dark:text-slate-400">
              Step {step} of 5
            </span>
            <button
              type="button"
              onClick={handleSkipOnboarding}
              disabled={loadingAI || loadingManual}
              className="text-xs font-medium text-[#64748B] hover:text-[#111827] dark:text-slate-400 dark:hover:text-white transition-colors"
            >
              Skip for now
            </button>
          </div>
        </div>
        <div className="mx-auto max-w-3xl mt-4 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-[#4F46E5] transition-all duration-300 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </header>

      {/* Main Centered Onboarding Card */}
      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-2xl rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-7 sm:p-10 shadow-sm">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.18 }}
                className="space-y-6"
              >
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#4F46E5] dark:text-indigo-400">
                    Welcome, {userName}
                  </p>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
                    What would you like to achieve?
                  </h1>
                  <p className="text-sm text-[#64748B] dark:text-slate-400">
                    Define one meaningful outcome you want to make real progress on.
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="onboard-goal"
                      className="block text-xs font-semibold text-[#111827] dark:text-slate-200 mb-1.5"
                    >
                      Your Goal
                    </label>
                    <input
                      id="onboard-goal"
                      type="text"
                      value={goalTitle}
                      onChange={(e) => setGoalTitle(e.target.value)}
                      placeholder="e.g., Launch my portfolio and land a senior product role"
                      className="w-full rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-3 text-sm text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#111827] dark:text-slate-200 mb-2">
                      Category
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {GOAL_CATEGORIES.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setCategory(cat)}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                            category === cat
                              ? 'bg-[#4F46E5] border-[#4F46E5] text-white'
                              : 'border-[#E5E7EB] dark:border-slate-700 text-[#64748B] dark:text-slate-300 hover:border-[#4F46E5]/50'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2">
                    <p className="text-xs font-medium text-[#64748B] dark:text-slate-400 mb-2">
                      Need inspiration? Select a starting template:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {STARTER_EXAMPLES.map((ex) => (
                        <button
                          key={ex.title}
                          type="button"
                          onClick={() => {
                            setGoalTitle(ex.title);
                            setCategory(ex.category);
                          }}
                          className="text-left rounded-xl border border-[#E5E7EB] dark:border-slate-800 px-3.5 py-2.5 text-xs hover:border-[#4F46E5]/50 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                        >
                          <span className="font-semibold text-[#111827] dark:text-white block">
                            {ex.title}
                          </span>
                          <span className="text-[#64748B] dark:text-slate-400">{ex.category}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.18 }}
                className="space-y-6"
              >
                <div className="space-y-2">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
                    Where are you starting from?
                  </h1>
                  <p className="text-sm text-[#64748B] dark:text-slate-400">
                    ORVETHA AI calibrates your first milestones and difficulty curve around your
                    current baseline.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {STARTING_LEVELS.map((lvl) => {
                    const active = startingPoint === lvl.label;
                    return (
                      <button
                        key={lvl.label}
                        type="button"
                        onClick={() => setStartingPoint(lvl.label)}
                        className={`text-left rounded-xl border p-4 transition-colors ${
                          active
                            ? 'border-[#4F46E5] bg-[#4F46E5]/[0.06] dark:bg-indigo-500/10'
                            : 'border-[#E5E7EB] dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-[#111827] dark:text-white">
                            {lvl.label}
                          </span>
                          {active && <Check className="h-4 w-4 text-[#4F46E5]" />}
                        </div>
                        <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">{lvl.desc}</p>
                      </button>
                    );
                  })}
                </div>

                <div>
                  <label
                    htmlFor="onboard-notes"
                    className="block text-xs font-semibold text-[#111827] dark:text-slate-200 mb-1.5"
                  >
                    Optional context (skills, constraints, or past progress)
                  </label>
                  <textarea
                    id="onboard-notes"
                    rows={3}
                    value={startingNotes}
                    onChange={(e) => setStartingNotes(e.target.value)}
                    placeholder="e.g., Already comfortable with React, want to strengthen system design..."
                    className="w-full rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                  />
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.18 }}
                className="space-y-6"
              >
                <div className="space-y-2">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
                    How much time can you dedicate daily?
                  </h1>
                  <p className="text-sm text-[#64748B] dark:text-slate-400">
                    Realistic daily budgets prevent burnout and keep your consistency streak intact.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[20, 30, 45, 60, 90, 120].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setDailyMinutes(mins)}
                      className={`rounded-xl border py-3.5 px-4 text-center transition-colors ${
                        dailyMinutes === mins
                          ? 'border-[#4F46E5] bg-[#4F46E5] text-white'
                          : 'border-[#E5E7EB] dark:border-slate-800 text-[#111827] dark:text-slate-100 hover:border-[#4F46E5]/50'
                      }`}
                    >
                      <span className="font-mono text-lg font-bold tabular-nums">{mins}m</span>
                      <span
                        className={`block text-[11px] mt-0.5 ${
                          dailyMinutes === mins
                            ? 'text-indigo-100'
                            : 'text-[#64748B] dark:text-slate-400'
                        }`}
                      >
                        per day
                      </span>
                    </button>
                  ))}
                </div>

                <div className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-[#111827] dark:text-white">Fine-tune daily commitment</span>
                    <span className="font-mono tabular-nums text-[#4F46E5] dark:text-indigo-400">
                      {dailyMinutes} minutes / day
                    </span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={180}
                    step={5}
                    value={dailyMinutes}
                    onChange={(e) => setDailyMinutes(Number(e.target.value))}
                    className="w-full accent-[#4F46E5]"
                  />
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.18 }}
                className="space-y-6"
              >
                <div className="space-y-2">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
                    When would you like to achieve your goal?
                  </h1>
                  <p className="text-sm text-[#64748B] dark:text-slate-400">
                    Pick a target horizon so ORVETHA AI can space your milestones accurately.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: '30 Days', days: 30 },
                    { label: '60 Days', days: 60 },
                    { label: '90 Days', days: 90 },
                    { label: '6 Months', days: 180 },
                  ].map((preset) => {
                    const presetDate = addDaysToToday(preset.days);
                    const active = deadline === presetDate;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setDeadline(presetDate)}
                        className={`rounded-xl border py-3 px-4 text-left transition-colors ${
                          active
                            ? 'border-[#4F46E5] bg-[#4F46E5]/[0.07] dark:bg-indigo-500/15'
                            : 'border-[#E5E7EB] dark:border-slate-800 hover:border-[#4F46E5]/50'
                        }`}
                      >
                        <span className="block text-sm font-semibold text-[#111827] dark:text-white">
                          {preset.label}
                        </span>
                        <span className="block text-xs font-mono tabular-nums text-[#64748B] dark:text-slate-400 mt-0.5">
                          {presetDate}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div>
                  <label
                    htmlFor="onboard-deadline"
                    className="block text-xs font-semibold text-[#111827] dark:text-slate-200 mb-1.5"
                  >
                    Or choose an exact target date
                  </label>
                  <input
                    id="onboard-deadline"
                    type="date"
                    min={addDaysToToday(7)}
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full sm:w-64 rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm font-mono text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                  />
                </div>
              </motion.div>
            )}

            {step === 5 && (
              <motion.div
                key="step5"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.18 }}
                className="space-y-6"
              >
                <div className="space-y-2">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
                    Let’s create your personalized roadmap.
                  </h1>
                  <p className="text-sm text-[#64748B] dark:text-slate-400">
                    Review your blueprint below. ORVETHA AI will generate sequential milestones,
                    weekly objectives, and right-sized daily actions.
                  </p>
                </div>

                <div className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 p-5 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                        {category}
                      </p>
                      <p className="text-base font-bold text-[#111827] dark:text-white mt-0.5">
                        {goalTitle}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#E5E7EB] dark:border-slate-800 text-xs">
                    <div>
                      <span className="text-[#64748B] dark:text-slate-400 block">Starting Level</span>
                      <span className="font-semibold text-[#111827] dark:text-white">
                        {startingPoint}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#64748B] dark:text-slate-400 block">Daily Budget</span>
                      <span className="font-semibold font-mono tabular-nums text-[#111827] dark:text-white">
                        {dailyMinutes} min / day
                      </span>
                    </div>
                    <div>
                      <span className="text-[#64748B] dark:text-slate-400 block">Target Date</span>
                      <span className="font-semibold font-mono tabular-nums text-[#111827] dark:text-white">
                        {deadline}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={handleGenerateAIRoadmap}
                    disabled={loadingAI || loadingManual}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-60 px-5 py-3 text-sm font-semibold text-white transition-colors"
                  >
                    {loadingAI ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Building Your AI Roadmap...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        Generate My AI Roadmap
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleManualCreate}
                    disabled={loadingAI || loadingManual}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 px-5 py-3 text-sm font-semibold text-[#111827] dark:text-white transition-colors"
                  >
                    {loadingManual && <Loader2 className="h-4 w-4 animate-spin" />}
                    Create Without AI
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {errorMsg && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300"
            >
              {errorMsg}
            </div>
          )}

          {/* Footer Navigation */}
          <div className="mt-8 pt-6 border-t border-[#E5E7EB] dark:border-slate-800 flex items-center justify-between">
            <button
              type="button"
              onClick={handleBack}
              disabled={step === 1 || loadingAI || loadingManual}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#64748B] hover:text-[#111827] dark:text-slate-400 dark:hover:text-white disabled:opacity-40 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>

            {step < 5 && (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 rounded-lg bg-[#111827] dark:bg-white text-white dark:text-[#111827] hover:opacity-90 px-5 py-2.5 text-sm font-semibold transition-opacity"
              >
                Continue
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
