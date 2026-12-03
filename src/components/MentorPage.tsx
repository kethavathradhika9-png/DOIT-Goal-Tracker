import React, { useEffect, useRef, useState } from 'react';
import { Bot, RotateCcw, Send } from 'lucide-react';
import { apiRequest, computeGoalProgress } from '../lib/api';
import type { ChatMessage, WorkspaceData } from '../types';

interface MentorPageProps {
  token: string;
  workspace: WorkspaceData;
  onWorkspaceUpdate: (workspace: WorkspaceData) => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

const SUGGESTED_PROMPTS = [
  'Help me understand my roadmap.',
  'I am falling behind.',
  'Make my plan easier.',
  'Help me improve my consistency.',
  'What should I focus on today?',
];

export const MentorPage: React.FC<MentorPageProps> = ({
  token,
  workspace,
  onWorkspaceUpdate,
  onNotify,
}) => {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [workspace.chatHistory.length, sending]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const optimisticMsg: ChatMessage = {
      id: `temp-${Date.now()}`,
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    };

    onWorkspaceUpdate({
      ...workspace,
      chatHistory: [...workspace.chatHistory, optimisticMsg],
    });
    setInput('');
    setSending(true);

    try {
      const res = await apiRequest<{ chatHistory: ChatMessage[] }>('/api/ai/mentor', {
        method: 'POST',
        token,
        body: { message: trimmed },
      });
      onWorkspaceUpdate({
        ...workspace,
        chatHistory: res.chatHistory,
      });
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to reach AI Mentor.');
      // Roll back optimistic message if request failed
      onWorkspaceUpdate({
        ...workspace,
        chatHistory: workspace.chatHistory,
      });
    } finally {
      setSending(false);
    }
  };

  const handleResetHistory = async () => {
    try {
      const res = await apiRequest<{ chatHistory: ChatMessage[] }>('/api/ai/mentor/history', {
        method: 'DELETE',
        token,
      });
      onWorkspaceUpdate({ ...workspace, chatHistory: res.chatHistory });
      onNotify('info', 'Started a fresh coaching thread.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to clear history.');
    }
  };

  const activeGoals = workspace.goals.filter((g) => g.status === 'active');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827] dark:text-white">
            AI Mentor
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            Contextual coaching grounded in your active goals, daily tasks, and consistency streak.
          </p>
        </div>
        <button
          type="button"
          onClick={handleResetHistory}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-[#111827] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors self-start sm:self-auto"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          New Thread
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Conversation Panel */}
        <div className="lg:col-span-8 rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col h-[600px] overflow-hidden">
          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
            {workspace.chatHistory.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? 'bg-[#4F46E5] text-white'
                        : 'border border-[#E5E7EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 text-[#111827] dark:text-slate-100'
                    }`}
                  >
                    {!isUser && (
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#4F46E5] dark:text-indigo-400 mb-1">
                        <Bot className="h-3.5 w-3.5" />
                        DOIT Mentor
                      </div>
                    )}
                    {msg.content}
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex justify-start">
                <div className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 px-4 py-3 text-xs text-[#64748B] flex items-center gap-2">
                  <span className="inline-flex gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#4F46E5] animate-bounce" />
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-[#4F46E5] animate-bounce"
                      style={{ animationDelay: '120ms' }}
                    />
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-[#4F46E5] animate-bounce"
                      style={{ animationDelay: '240ms' }}
                    />
                  </span>
                  Reviewing your goals and schedule...
                </div>
              </div>
            )}
          </div>

          {/* Suggested Prompts */}
          <div className="px-5 py-3 border-t border-[#E5E7EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60">
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={sending}
                  onClick={() => sendMessage(prompt)}
                  className="rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-[#4F46E5] px-3 py-1.5 text-xs font-medium text-[#111827] dark:text-slate-200 transition-colors disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          {/* Input Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-4 border-t border-[#E5E7EB] dark:border-slate-800 flex items-center gap-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask your DOIT Mentor how to adapt your plan or prioritize today..."
              className="flex-1 rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 px-4 py-2.5 text-sm text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              aria-label="Send message"
              className="inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-50 px-4 py-2.5 text-sm font-semibold text-white transition-colors shrink-0"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </div>

        {/* Right Context Panel (Makes it feel like DOIT, not a generic chat clone) */}
        <aside className="lg:col-span-4 rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
          <div>
            <h2 className="font-display text-sm font-bold text-[#111827] dark:text-white">
              Live Coaching Context
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
              Your mentor sees your current metrics so advice stays specific.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E5E7EB] dark:border-slate-800 p-3">
              <p className="text-[11px] text-[#64748B]">Daily Budget</p>
              <p className="font-mono text-base font-bold tabular-nums text-[#111827] dark:text-white mt-0.5">
                {workspace.user.dailyMinutes}m
              </p>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E5E7EB] dark:border-slate-800 p-3">
              <p className="text-[11px] text-[#64748B]">Active Streak</p>
              <p className="font-mono text-base font-bold tabular-nums text-[#16A34A] mt-0.5">
                {workspace.metrics.currentStreakDays} days
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-[#111827] dark:text-white">
              Active Goals Tracked
            </p>
            {activeGoals.length === 0 ? (
              <p className="text-xs text-[#64748B]">No active goals yet.</p>
            ) : (
              activeGoals.map((g) => {
                const pct = computeGoalProgress(g, workspace.tasks);
                return (
                  <div
                    key={g.id}
                    className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#111827] dark:text-white truncate">
                        {g.title}
                      </span>
                      <span className="font-mono tabular-nums text-[#4F46E5] dark:text-indigo-400 shrink-0">
                        {pct}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#4F46E5]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
