import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('ORVETHA AI UI ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Something went wrong while loading your workspace. Please refresh the page.';
      if (this.state.message.includes('Missing or insufficient permissions')) {
        friendly = 'Access was denied by database security rules. Please sign out and sign back in with Google.';
      } else if (this.state.message.includes('Quota exceeded')) {
        friendly = 'Daily free database quota reached. It resets automatically at midnight Pacific time.';
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[#050507] p-6">
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0D0B14] p-6 text-center space-y-4 shadow-xl">
            <h1 className="font-display text-xl font-bold text-white">
              Unable to load ORVETHA AI
            </h1>
            <p className="text-sm text-zinc-400">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6366F1] hover:from-[#8B5CF6] hover:to-[#7C3AED] px-5 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
