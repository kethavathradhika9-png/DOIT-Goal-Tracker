import React, { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { ArrowLeft, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { startLocalDemo } from '../lib/demoStore';
import { auth, googleProvider } from '../lib/firebase';
import { loadWorkspace } from '../lib/firestoreStore';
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
  const [errorMsg, setErrorMsg] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setSigningIn(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const workspace = await loadWorkspace(cred.user);
      onNotify(
        'success',
        mode === 'signup'
          ? 'Your ORVETHA AI workspace is ready!'
          : `Welcome back, ${workspace.user.name.split(' ')[0]}!`
      );
      onAuthSuccess(`firebase:${cred.user.uid}`, workspace);
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      if (raw.includes('popup-closed-by-user') || raw.includes('cancelled-popup-request')) {
        setErrorMsg('Sign-in popup was closed. Please click Continue with Google to try again.');
      } else if (raw.includes('popup-blocked')) {
        setErrorMsg('Your browser blocked the sign-in popup. Please allow popups for this site.');
      } else {
        setErrorMsg('Unable to sign in with Google right now. Please try again shortly.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleDemo = () => {
    setErrorMsg('');
    const res = startLocalDemo();
    onNotify('info', 'Entered isolated ORVETHA AI demo sandbox (changes stay in your browser).');
    onAuthSuccess(res.token, res.workspace);
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#050507] text-[#F5F3FF]">
      {/* Left Auth Panel */}
      <div className="lg:col-span-6 flex flex-col justify-between p-6 sm:p-10 lg:p-14 bg-[#07070B] border-r border-white/[0.08]">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onChangeMode('landing')}
            className="inline-flex items-center gap-2 text-sm font-medium text-zinc-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </button>
          <BrandMark size="sm" inverted />
        </div>

        <div className="mx-auto w-full max-w-md py-10 space-y-6">
          <div className="space-y-2">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-white">
              {mode === 'signup' ? 'Launch your workspace' : 'Welcome back'}
            </h1>
            <p className="text-sm text-zinc-400">
              {mode === 'signup'
                ? 'Sign in with Google to save your goals, AI roadmaps, and progress securely in Cloud Firestore.'
                : 'Sign in with Google to continue inside your ORVETHA AI workspace across devices.'}
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/40 bg-red-950/40 px-4 py-3 text-sm text-red-200"
            >
              {errorMsg}
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              disabled={signingIn}
              onClick={handleGoogleSignIn}
              className="w-full inline-flex items-center justify-center gap-3 rounded-xl border border-white/15 bg-white text-[#050507] hover:bg-zinc-200 px-4 py-3 text-sm font-semibold shadow-sm transition-colors disabled:opacity-60"
            >
              {signingIn ? (
                <Loader2 className="h-4 w-4 animate-spin text-[#7C3AED]" />
              ) : (
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
              )}
              {signingIn ? 'Signing in...' : 'Continue with Google'}
            </button>

            <div className="relative py-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/10" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-[#07070B] px-3 text-xs text-zinc-500">
                  or preview without signing in
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={signingIn}
              onClick={handleDemo}
              className="w-full rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6366F1] hover:from-[#8B5CF6] hover:to-[#7C3AED] px-4 py-3 text-sm font-semibold text-white transition-all disabled:opacity-60"
            >
              Try Interactive Demo Sandbox
            </button>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-2.5 text-xs text-zinc-400">
            <div className="flex items-start gap-2">
              <ShieldCheck className="h-4 w-4 text-[#A855F7] shrink-0 mt-0.5" />
              <p>
                Google Sign-In keeps your account protected without separate passwords. Your goals
                and tasks are isolated privately to your account in Cloud Firestore.
              </p>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#C084FC] shrink-0 mt-0.5" />
              <p>
                Live Gemini AI Roadmaps, AI Mentor, and Insights are enabled for signed-in Google
                accounts. Demo mode runs safely inside your browser only.
              </p>
            </div>
          </div>

          <p className="text-center text-xs text-zinc-400">
            {mode === 'signup' ? (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    onChangeMode('login');
                  }}
                  className="font-semibold text-[#C084FC] hover:text-white transition-colors"
                >
                  Sign in
                </button>
              </>
            ) : (
              <>
                New to ORVETHA AI?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    onChangeMode('signup');
                  }}
                  className="font-semibold text-[#C084FC] hover:text-white transition-colors"
                >
                  Create a free account
                </button>
              </>
            )}
          </p>
        </div>

        <p className="text-xs text-zinc-500">
          ORVETHA AI · Building Intelligent Digital Experiences
        </p>
      </div>

      {/* Right Branded Orbital Panel */}
      <div className="hidden lg:block lg:col-span-6 relative overflow-hidden bg-[#050507]">
        <img
          src="/src/assets/images/orvetha_hero_orbital_1798552124152.jpg"
          alt="Black and luminous violet orbital sphere for ORVETHA AI"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center opacity-90"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/35 to-transparent flex flex-col justify-end p-12 text-white">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C084FC] mb-3">
            ORVETHA Workspace
          </p>
          <h2 className="font-display text-3xl font-extrabold leading-tight max-w-md mb-3">
            Building Intelligent Digital Experiences.
          </h2>
          <p className="text-sm text-zinc-300 max-w-md leading-relaxed">
            Your goals, adaptive roadmaps, and daily actions stay safely synced across refreshes
            and devices.
          </p>
        </div>
      </div>
    </div>
  );
};
