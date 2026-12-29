import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import express, { Request, Response, NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';

const PORT = Number(process.env.PORT) || 3000;

// Load Firebase projectId for stateless ID-token verification (needs no IAM permissions)
function loadFirebaseProjectId(): string | null {
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (!fs.existsSync(cfgPath)) return null;
    const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { projectId?: string };
    if (!raw.projectId || raw.projectId === 'remixed-project-id') return null;
    return raw.projectId;
  } catch {
    return null;
  }
}

const firebaseProjectId = loadFirebaseProjectId();
if (firebaseProjectId) {
  const adminApp = getApps().length
    ? getApp()
    : initializeApp({ projectId: firebaseProjectId });
  void adminApp;
}

interface AuthenticatedRequest extends Request {
  authUserId?: string;
}

// Per-user in-memory rate limiter for Gemini AI routes (protects free-tier quota)
const aiRateBuckets = new Map<string, { count: number; resetAt: number }>();
const AI_WINDOW_MS = 60_000;
const AI_MAX_PER_WINDOW = 10;

function checkAiRateLimit(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const key = req.authUserId || req.ip || 'anon';
  const now = Date.now();
  const entry = aiRateBuckets.get(key);
  if (!entry || entry.resetAt <= now) {
    aiRateBuckets.set(key, { count: 1, resetAt: now + AI_WINDOW_MS });
    next();
    return;
  }
  if (entry.count >= AI_MAX_PER_WINDOW) {
    res.status(429).json({
      error: 'Too many AI requests in a short time. Please wait a minute and try again.',
    });
    return;
  }
  entry.count += 1;
  next();
}

async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!firebaseProjectId) {
    res.status(503).json({ error: 'Firebase authentication is not configured.' });
    return;
  }
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Please sign in with Google to use AI features.' });
    return;
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken) {
    res.status(401).json({ error: 'Authentication token missing.' });
    return;
  }
  try {
    const decoded = await getAdminAuth().verifyIdToken(idToken);
    if (!decoded.uid) {
      res.status(401).json({ error: 'Invalid session. Please sign in again.' });
      return;
    }
    req.authUserId = decoded.uid;
    next();
  } catch {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }
}

function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
      timeout: 20000,
    },
  });
}

function isTransientAIError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return /503|504|502|UNAVAILABLE|DEADLINE_EXCEEDED|high demand|overloaded|429|RESOURCE_EXHAUSTED|try again later|ECONNRESET|fetch failed|timeout|aborted/i.test(
    raw
  );
}

function formatAIError(err: unknown, context: string): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|PERMISSION_DENIED|403|401/i.test(raw)) {
    return `${context}: Your Gemini API key appears invalid or lacks permission. Please check it in Settings > Secrets.`;
  }
  if (/503|504|502|UNAVAILABLE|DEADLINE_EXCEEDED|high demand|overloaded|timeout|aborted/i.test(raw)) {
    return `${context}: Gemini is temporarily busy right now. Please try again in a minute, or click "Create Without AI" to keep going immediately.`;
  }
  if (/429|RESOURCE_EXHAUSTED|quota/i.test(raw)) {
    return `${context}: Free-tier API rate limit reached. Please wait a minute and try again, or add your goal manually.`;
  }
  return `${context}: Unable to reach Gemini right now. Please try again shortly.`;
}

function delayMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    promise.finally(() => {
      if (timer) clearTimeout(timer);
    }),
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(new Error(`DEADLINE_EXCEEDED: Request timed out after ${ms}ms`));
      }, ms);
    }),
  ]);
}

async function generateWithFallback(
  ai: GoogleGenAI,
  input: string,
  options: {
    systemInstruction: string;
    responseFormat?: {
      type: 'text';
      mime_type: 'application/json';
      schema: Record<string, unknown>;
    };
  }
): Promise<string> {
  const attempts: Array<{
    model: string;
    thinkingLevel: 'minimal' | 'low';
    waitBeforeMs: number;
    timeoutMs: number;
  }> = [
    { model: 'gemini-3.5-flash-lite', thinkingLevel: 'minimal', waitBeforeMs: 0, timeoutMs: 15000 },
    { model: 'gemini-3.5-flash-lite', thinkingLevel: 'minimal', waitBeforeMs: 500, timeoutMs: 15000 },
    { model: 'gemini-helium', thinkingLevel: 'low', waitBeforeMs: 350, timeoutMs: 20000 },
    { model: 'gemini-4-hydrogen', thinkingLevel: 'low', waitBeforeMs: 350, timeoutMs: 20000 },
  ];

  let lastError: unknown;
  for (const attempt of attempts) {
    if (attempt.waitBeforeMs > 0) {
      await delayMs(attempt.waitBeforeMs);
    }
    try {
      const interaction = await withTimeout(
        ai.interactions.create({
          model: attempt.model,
          input,
          system_instruction: options.systemInstruction,
          generation_config: { thinking_level: attempt.thinkingLevel },
          ...(options.responseFormat ? { response_format: options.responseFormat } : {}),
          store: false,
        }),
        attempt.timeoutMs
      );
      const output = (interaction.output_text ?? '').trim();
      if (!output) {
        throw new Error('503 UNAVAILABLE: Empty response from Gemini.');
      }
      return output;
    } catch (err) {
      lastError = err;
      if (!isTransientAIError(err)) {
        throw err;
      }
    }
  }
  throw lastError;
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDaysISO(baseISO: string, days: number): string {
  const date = new Date(`${baseISO}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, persistence: 'firestore' });
  });

  // AI Roadmap Generation (Firebase ID token verified + rate limited; client saves result to Firestore)
  app.post(
    '/api/ai/roadmap',
    requireFirebaseAuth,
    checkAiRateLimit,
    async (req: AuthenticatedRequest, res) => {
      const goalTitle = typeof req.body?.goalTitle === 'string' ? req.body.goalTitle.trim().slice(0, 160) : '';
      const description =
        typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 1000) : '';
      const category =
        typeof req.body?.category === 'string' ? req.body.category.trim().slice(0, 40) : 'Personal Development';
      const startingPoint =
        typeof req.body?.startingPoint === 'string' ? req.body.startingPoint.trim().slice(0, 200) : 'Starting fresh';
      const dailyMinutes = Math.max(15, Math.min(360, Number(req.body?.dailyMinutes) || 45));
      const deadline =
        typeof req.body?.deadline === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.deadline)
          ? req.body.deadline
          : addDaysISO(todayISO(), 45);

      if (goalTitle.length < 3) {
        res.status(400).json({ error: 'Please describe your goal (at least 3 characters).' });
        return;
      }

      const ai = getGenAIClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Gemini AI is not configured in Settings > Secrets yet. You can add your goal manually below.',
        });
        return;
      }

      try {
        const today = todayISO();
        const prompt = `Design a structured, realistic execution roadmap for this goal.
Goal: ${goalTitle}
Category: ${category}
Additional Context: ${description || 'None provided'}
Starting Level / Current State: ${startingPoint}
Daily Time Budget: ${dailyMinutes} minutes per day
Target Deadline: ${deadline} (Today is ${today})

Create:
- A clear, concise 1-sentence goal description
- An estimated timeline label (e.g. "6 Weeks")
- 3 to 4 sequential milestones with realistic due dates between ${today} and ${deadline}
- 4 weekly objectives covering the first month
- 5 concrete daily tasks scheduled starting today (${today}) and the next 2 days, sized to fit within ${dailyMinutes} minutes/day, with Morning/Afternoon/Evening slots and High/Medium/Low priority
- 3 specific, practical recommended resources (guides, exercises, tools) without inventing fake URLs.`;

        const outputText = await generateWithFallback(ai, prompt, {
          systemInstruction:
            'You are ORVETHA AI, an elite execution strategist. Output practical, concrete, non-generic milestones and tasks tailored to the user’s exact daily time budget and starting level.',
          responseFormat: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                refinedDescription: { type: 'string' },
                estimatedTimeline: { type: 'string' },
                milestones: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      title: { type: 'string' },
                      description: { type: 'string' },
                      daysFromToday: { type: 'integer' },
                    },
                    required: ['title', 'description', 'daysFromToday'],
                  },
                },
                weeklyObjectives: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      weekNumber: { type: 'integer' },
                      title: { type: 'string' },
                      focusArea: { type: 'string' },
                    },
                    required: ['weekNumber', 'title', 'focusArea'],
                  },
                },
                tasks: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      title: { type: 'string' },
                      description: { type: 'string' },
                      estimatedMinutes: { type: 'integer' },
                      priority: { type: 'string' },
                      timeOfDay: { type: 'string' },
                      dayOffset: { type: 'integer' },
                    },
                    required: [
                      'title',
                      'description',
                      'estimatedMinutes',
                      'priority',
                      'timeOfDay',
                      'dayOffset',
                    ],
                  },
                },
                resources: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      title: { type: 'string' },
                      type: { type: 'string' },
                      duration: { type: 'string' },
                      note: { type: 'string' },
                    },
                    required: ['title', 'type', 'duration', 'note'],
                  },
                },
              },
              required: [
                'refinedDescription',
                'estimatedTimeline',
                'milestones',
                'weeklyObjectives',
                'tasks',
                'resources',
              ],
            },
          },
        });

        const roadmap = JSON.parse(outputText || '{}') as Record<string, unknown>;
        res.json({ roadmap });
      } catch (err) {
        res.status(503).json({ error: formatAIError(err, 'AI Roadmap') });
      }
    }
  );

  // AI Mentor Chat
  app.post(
    '/api/ai/mentor',
    requireFirebaseAuth,
    checkAiRateLimit,
    async (req: AuthenticatedRequest, res) => {
      const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
      if (!message || message.length > 2000) {
        res.status(400).json({ error: 'Please enter a message between 1 and 2000 characters.' });
        return;
      }

      const ai = getGenAIClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Gemini AI is unavailable because no API key is configured in Settings > Secrets.',
        });
        return;
      }

      const ctx = req.body?.context && typeof req.body.context === 'object' ? req.body.context : {};
      const userName = typeof ctx.userName === 'string' ? ctx.userName.slice(0, 80) : 'User';
      const recentTurns = Array.isArray(ctx.recentTurns)
        ? ctx.recentTurns
            .slice(-6)
            .map(
              (m: { role?: string; content?: string }) =>
                `${m.role === 'user' ? 'User' : 'Mentor'}: ${String(m.content || '').slice(0, 400)}`
            )
            .join('\n')
        : '';

      const contextSummary = ctx.contextSharingDisabled
        ? `User Name: ${userName}. (User disabled detailed goal sharing in Privacy Settings; offer general execution coaching.)`
        : JSON.stringify(ctx).slice(0, 4000);

      try {
        const replyText =
          (await generateWithFallback(
            ai,
            `${recentTurns ? `Recent conversation:\n${recentTurns}\n\n` : ''}User: ${message}`,
            {
              systemInstruction: `You are the ORVETHA AI Mentor — an intelligent, calm, practical execution coach (inspired by the clarity of Linear and thoughtful discipline of a senior coach).
Give grounded, concrete, encouraging, and concise advice tied directly to the user's real goals, tasks, and streak below. Use short paragraphs or crisp bullet points (no cheesy hype or emojis). Keep responses under 180 words unless asked for deeper detail.

Current User Context:
${contextSummary}`,
            }
          )) ||
          'Focus on completing your highest-priority morning task first to preserve momentum.';

        res.json({ replyText });
      } catch (err) {
        res.status(503).json({ error: formatAIError(err, 'AI Mentor') });
      }
    }
  );

  // AI Insights Refresh
  app.post(
    '/api/ai/insights',
    requireFirebaseAuth,
    checkAiRateLimit,
    async (req: AuthenticatedRequest, res) => {
      const ai = getGenAIClient();
      if (!ai) {
        res.status(503).json({
          error: 'Gemini AI is unavailable because no API key is configured in Settings > Secrets.',
        });
        return;
      }

      const summaryStr = JSON.stringify(req.body?.summary || {}).slice(0, 4000);

      try {
        const outputText = await generateWithFallback(
          ai,
          `Analyze this user's productivity snapshot and generate 3 specific, actionable insights:\n${summaryStr}`,
          {
            systemInstruction:
              'Generate 3 crisp, actionable ORVETHA AI dashboard insights based strictly on the provided user data. Valid targetPage values are: tasks, roadmaps, progress, goals, mentor.',
            responseFormat: {
              type: 'text',
              mime_type: 'application/json',
              schema: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    recommendation: { type: 'string' },
                    impact: { type: 'string' },
                    actionLabel: { type: 'string' },
                    targetPage: { type: 'string' },
                  },
                  required: ['title', 'recommendation', 'impact', 'actionLabel', 'targetPage'],
                },
              },
            },
          }
        );

        const insights = JSON.parse(outputText || '[]') as Array<Record<string, unknown>>;
        res.json({ insights });
      } catch (err) {
        res.status(503).json({ error: formatAIError(err, 'AI Insights') });
      }
    }
  );

  // Vite Dev Middleware or Static Production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ORVETHA AI server running on http://localhost:${PORT}`);
  });
}

startServer();
