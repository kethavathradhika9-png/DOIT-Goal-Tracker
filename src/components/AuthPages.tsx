import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Loader2 } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { apiRequest } from '../lib/api';
import type { PublicRoute, WorkspaceData } from '../types';

interface AuthPagesProps {
  mode: Exclude<PublicRoute, 'landing'>;
  onChangeMode: (mode: PublicRoute) => void;
  onAuthSuccess: (token: string, workspace: WorkspaceData) => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const AuthPages: React.FC<AuthPagesProps> = ({
  mode,
  onChangeMode,
  onAuthSuccess,
  onNotify,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const resetMessages = () => {
    setErrorMsg('');
    setInfoMsg('');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ token: string; workspace: WorkspaceData }>(
        '/api/auth/login',
        {
          method: 'POST',
          body: { email: email.trim(), password, rememberMe },
        }
      );
      onAuthSuccess(res.token, res.workspace);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (name.trim().length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ token: string; workspace: WorkspaceData }>(
        '/api/auth/signup',
        {
          method: 'POST',
          body: { name: name.trim(), email: email.trim(), password },
        }
      );
      onNotify('success', 'Welcome to DOIT! Let’s personalize your first roadmap.');
      onAuthSuccess(res.token, res.workspace);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: { email: email.trim() },
      });
      setInfoMsg(res.message);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to process request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async () => {
    resetMessages();
    setDemoLoading(true);
    try {
      const res = await apiRequest<{ token: string; workspace: WorkspaceData }>(
        '/api/auth/demo',
        { method: 'POST' }
      );
      onNotify('info', 'Signed in to the interactive DOIT demo workspace.');
      onAuthSuccess(res.token, res.workspace);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not load demo workspace.');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F8FAFC] dark:bg-[#0B0F19]">
      {/* Left Form Panel */}
      <div className="lg:col-span-6 flex flex-col justify-between p-6 sm:p-10 lg:p-14 bg-white dark:bg-slate-950">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onChangeMode('landing')}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#64748B] hover:text-[#111827] dark:text-slate-400 dark:hover:text-white transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </button>
          <BrandMark size="sm" />
        </div>

        <div className="mx-auto w-full max-w-md py-10">
          {mode === 'login' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#111827] dark:text-white">
                  Welcome back
                </h1>
                <p className="text-sm text-[#64748B] dark:text-slate-400">
                  Sign in to continue executing your daily roadmap.
                </p>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300"
                >
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-semibold text-[#111827] dark:text-slate-200 mb-1.5"
                  >
                    Email address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full rounded-lg border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-semibold text-[#111827] dark:text-slate-200 mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-lg border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 pr-10 text-sm text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 right-0 flex items-center px-3 text-[#64748B] hover:text-[#111827] dark:hover:text-white"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <label className="inline-flex items-center gap-2 text-[#64748B] dark:text-slate-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-[#4F46E5] focus:ring-[#4F46E5]"
                    />
                    Remember me
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      resetMessages();
                      onChangeMode('forgot-password');
                    }}
                    className="font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-60 py-2.5 text-sm font-semibold text-white transition-colors"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Sign In
                </button>
              </form>

              <div className="relative py-1">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[#E5E7EB] dark:border-slate-800" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-white dark:bg-slate-950 px-3 text-[#64748B] dark:text-slate-400">
                    or
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDemo}
                disabled={demoLoading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#E5E7EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 py-2.5 text-sm font-semibold text-[#111827] dark:text-slate-100 transition-colors"
              >
                {demoLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                Explore Interactive Demo Workspace
              </button>

              <p className="text-center text-sm text-[#64748B] dark:text-slate-400">
                New to DOIT?{' '}
                <button
                  type="button"
                  onClick={() => {
                    resetMessages();
                    onChangeMode('signup');
                  }}
                  className="font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline"
                >
                  Create an account
                </button>
              </p>
            </div>
          )}

          {mode === 'signup' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#111827] dark:text-white">
                  Create your DOIT account
                </h1>
                <p className="text-sm text-[#64748B] dark:text-slate-400">
                  From intention to achievement in less than two minutes.
                </p>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300"
                >
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleSignup} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="signup-name"
                    className="block text-xs font-semibold text-[#111827] dark:text-slate-200 mb-1.5"
                  >
                    Full name
                  </label>
                  <input
                    id="signup-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jordan Taylor"
                    className="w-full rounded-lg border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="signup-email"
                    className="block text-xs font-semibold text-[#111827] dark:text-slate-200 mb-1.5"
                  >
                    Email address
                  </label>
                  <input
                    id="signup-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jordan@domain.com"
                    className="w-full rounded-lg border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="signup-password"
                    className="block text-xs font-semibold text-[#111827] dark:text-slate-200 mb-1.5"
                  >
                    Password (minimum 8 characters)
                  </label>
                  <div className="relative">
                    <input
                      id="signup-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a strong password"
                      className="w-full rounded-lg border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 pr-10 text-sm text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 right-0 flex items-center px-3 text-[#64748B] hover:text-[#111827] dark:hover:text-white"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="signup-confirm"
                    className="block text-xs font-semibold text-[#111827] dark:text-slate-200 mb-1.5"
                  >
                    Confirm password
                  </label>
                  <div className="relative">
                    <input
                      id="signup-confirm"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat your password"
                      className="w-full rounded-lg border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 pr-10 text-sm text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                      className="absolute inset-y-0 right-0 flex items-center px-3 text-[#64748B] hover:text-[#111827] dark:hover:text-white"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-60 py-2.5 text-sm font-semibold text-white transition-colors"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Create Account
                </button>
              </form>

              <p className="text-center text-sm text-[#64748B] dark:text-slate-400">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    resetMessages();
                    onChangeMode('login');
                  }}
                  className="font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline"
                >
                  Sign in
                </button>
              </p>
            </div>
          )}

          {mode === 'forgot-password' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#111827] dark:text-white">
                  Reset your password
                </h1>
                <p className="text-sm text-[#64748B] dark:text-slate-400">
                  Enter the email linked to your DOIT account and we will send recovery steps.
                </p>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300"
                >
                  {errorMsg}
                </div>
              )}

              {infoMsg && (
                <div className="rounded-xl border border-[#16A34A]/30 bg-[#16A34A]/10 px-4 py-3 text-sm text-[#16A34A]">
                  {infoMsg}
                </div>
              )}

              <form onSubmit={handleForgot} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="forgot-email"
                    className="block text-xs font-semibold text-[#111827] dark:text-slate-200 mb-1.5"
                  >
                    Email address
                  </label>
                  <input
                    id="forgot-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full rounded-lg border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-60 py-2.5 text-sm font-semibold text-white transition-colors"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Send Reset Instructions
                </button>
              </form>

              <p className="text-center text-sm text-[#64748B] dark:text-slate-400">
                Remembered your password?{' '}
                <button
                  type="button"
                  onClick={() => {
                    resetMessages();
                    onChangeMode('login');
                  }}
                  className="font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline"
                >
                  Back to Sign In
                </button>
              </p>
            </div>
          )}
        </div>

        <p className="text-xs text-[#64748B] dark:text-slate-500">
          DOIT · Stop Planning Forever. Start Making Progress.
        </p>
      </div>

      {/* Right Split Visual Panel */}
      <div className="hidden lg:flex lg:col-span-6 relative overflow-hidden bg-[#111827]">
        <img
          src="/src/assets/images/auth_split_visual_1796313144132.jpg"
          alt="Geometric stepped prism representing goal clarity and structured momentum"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#111827]/90 via-[#111827]/35 to-[#111827]/20" />
        <div className="relative z-10 mt-auto p-12 max-w-xl space-y-4">
          <p className="text-xs font-mono uppercase tracking-wider text-indigo-300">
            DOIT Execution System
          </p>
          <h2 className="font-display text-3xl font-bold text-white leading-tight text-balance">
            Build calm, measurable momentum every single day.
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Turn long-term ambitions into clear milestones, realistic daily sessions, and adaptive
            guidance whenever life shifts.
          </p>
        </div>
      </div>
    </div>
  );
};
