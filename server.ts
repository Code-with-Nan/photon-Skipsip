import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_ID = 'gemini-4-hydrogen';
const FALLBACK_MODEL_ID = 'gemini-3.1-flash-lite';

function getAI(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientHighDemandError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  const upper = msg.toUpperCase();
  return (
    upper.includes('503') ||
    upper.includes('UNAVAILABLE') ||
    upper.includes('HIGH DEMAND') ||
    upper.includes('OVERLOADED') ||
    upper.includes('429') ||
    upper.includes('RESOURCE_EXHAUSTED') ||
    upper.includes('ECONNRESET') ||
    upper.includes('ETIMEDOUT')
  );
}

type GenerateParams = Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'>;

async function generateWithRetryAndFallback(
  ai: GoogleGenAI,
  params: GenerateParams
) {
  let lastError: unknown;

  // Try primary model up to 3 times (initial + 2 retries with 1s delay)
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await ai.models.generateContent({
        ...params,
        model: MODEL_ID,
      });
    } catch (err) {
      lastError = err;
      if (!isTransientHighDemandError(err)) {
        throw err;
      }
      if (attempt < 3) {
        await sleep(1000);
      }
    }
  }

  // Fallback to lighter/faster Gemini model
  try {
    return await ai.models.generateContent({
      ...params,
      model: FALLBACK_MODEL_ID,
    });
  } catch (fallbackErr) {
    throw fallbackErr ?? lastError;
  }
}

function extractErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  let cleanText = raw;

  // Never forward raw JSON error payloads to the frontend
  if (raw.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as { error?: { message?: string; code?: number; status?: string } };
      if (parsed?.error?.message) {
        cleanText = parsed.error.message;
      }
    } catch {
      // ignore non-JSON
    }
  }

  const upper = cleanText.toUpperCase();
  if (cleanText.includes('GEMINI_API_KEY is not configured')) {
    return { status: 400, message: cleanText };
  }
  if (upper.includes('403') || upper.includes('PERMISSION_DENIED') || upper.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'Gemini API key is invalid or unauthorized. Please check Settings > Secrets.',
    };
  }
  if (upper.includes('503') || upper.includes('UNAVAILABLE') || upper.includes('HIGH DEMAND')) {
    return {
      status: 503,
      message: 'AI service is temporarily busy. Please try again in a moment.',
    };
  }
  if (upper.includes('429') || upper.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'AI quota is temporarily busy. Please try again in a moment.',
    };
  }
  if (cleanText.trim().startsWith('{')) {
    return { status: 500, message: 'AI service is temporarily unavailable. Please try again.' };
  }
  return { status: 500, message: cleanText || 'Unexpected server error while contacting Gemini.' };
}

interface GoalSummary {
  id: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, model: MODEL_ID });
  });

  // 1. Talk-to-Save Natural Language Logger
  app.post('/api/ai/parse-log', async (req: Request, res: Response) => {
    try {
      const { input, goals } = req.body as { input?: string; goals?: GoalSummary[] };
      if (!input || typeof input !== 'string' || !input.trim()) {
        res.status(400).json({ error: 'Please enter what you skipped or saved.' });
        return;
      }

      const safeGoals = Array.isArray(goals) && goals.length > 0
        ? goals
        : [{ id: 'default', name: 'Main Dream Goal', targetAmount: 50000, savedAmount: 0 }];

      const goalsContext = safeGoals
        .map(
          (g) =>
            `- "${g.name}" (Saved ₹${g.savedAmount.toLocaleString('en-IN')} / ₹${g.targetAmount.toLocaleString('en-IN')})`
        )
        .join('\n');

      const ai = getAI();
      const response = await generateWithRetryAndFallback(ai, {
        contents: `User savings log message: "${input.trim()}"

Available savings goals:
${goalsContext}

Extract the rupee amount saved (as a positive number in INR), a concise 2-5 word label for what was skipped or earned, pick the single best matching goal name verbatim from the list above (default to the first goal if unclear), and write an energetic, playful 1-sentence hype message celebrating their discipline.`,
        config: {
          systemInstruction:
            'You are SkipSip, an upbeat, witty gamified FinTech savings coach for Indian users using INR (₹). Always match one of the provided goal names exactly.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              amount: {
                type: Type.NUMBER,
                description: 'Amount saved in INR (positive number).',
              },
              item_skipped_or_source: {
                type: Type.STRING,
                description: 'Concise name of the skipped impulse or savings source.',
              },
              matched_goal_name: {
                type: Type.STRING,
                description: 'Exact name of the matched goal from the provided list.',
              },
              ai_hype_message: {
                type: Type.STRING,
                description: 'Playful 1-sentence congratulatory hype note mentioning the item and goal.',
              },
            },
            required: ['amount', 'item_skipped_or_source', 'matched_goal_name', 'ai_hype_message'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      if (!parsed.amount || parsed.amount <= 0) {
        res.status(422).json({
          error: 'Could not detect a valid rupee amount. Try including a number like "Skipped ₹250 coffee".',
        });
        return;
      }
      res.json(parsed);
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // 2. Impulse-to-Goal Screenshot Scanner (Gemini Vision)
  app.post('/api/ai/scan-cart', async (req: Request, res: Response) => {
    try {
      const { imageBase64, mimeType, goal } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        goal?: {
          name: string;
          targetAmount: number;
          savedAmount: number;
          nextLevelAmount: number;
          dailyPaceNeeded: number;
        };
      };

      if (!imageBase64 || !mimeType) {
        res.status(400).json({ error: 'Please upload a screenshot or image first.' });
        return;
      }

      const activeGoal = goal ?? {
        name: 'MacBook Air M3',
        targetAmount: 85000,
        savedAmount: 37900,
        nextLevelAmount: 38250,
        dailyPaceNeeded: 1200,
      };

      const ai = getAI();
      const imagePart = {
        inlineData: {
          mimeType,
          data: imageBase64,
        },
      };
      const textPart = {
        text: `Inspect this shopping cart, food delivery order, or product screenshot.
Identify the main product/order name, merchant or category, and the total price in INR (₹). If price is shown in USD or another currency, convert reasonably to INR; if multiple items exist, extract the order/cart total.
Then compare this purchase against the user's active goal: "${activeGoal.name}" (currently ₹${activeGoal.savedAmount.toLocaleString('en-IN')} saved out of ₹${activeGoal.targetAmount.toLocaleString('en-IN')}; next Saga level unlocks at ₹${activeGoal.nextLevelAmount.toLocaleString('en-IN')}; target daily pace is ₹${Math.max(150, Math.round(activeGoal.dailyPaceNeeded)).toLocaleString('en-IN')}/day).
Calculate days_delayed (a realistic integer >= 1 showing how many days buying this sets back their next Saga level or goal pace). Write a playful, snappy 1-sentence "sass_roast" and a motivating "encouragement" to skip it and bank the money instead.`,
      };

      const response = await generateWithRetryAndFallback(ai, {
        contents: { parts: [imagePart, textPart] },
        config: {
          systemInstruction:
            'You are SkipSip Vision, a sharp, humorous FinTech impulse-cart analyzer. Extract real values visible in the image accurately.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              product_name: {
                type: Type.STRING,
                description: 'Product or cart summary name extracted from image.',
              },
              price_inr: {
                type: Type.NUMBER,
                description: 'Total price in INR.',
              },
              merchant_or_category: {
                type: Type.STRING,
                description: 'Store/app name or category like Food Delivery, Electronics, Fashion.',
              },
              days_delayed: {
                type: Type.INTEGER,
                description: 'Estimated days this impulse purchase delays reaching the next level or goal.',
              },
              sass_roast: {
                type: Type.STRING,
                description: 'Witty 1-sentence reality check about the impulse purchase.',
              },
              encouragement: {
                type: Type.STRING,
                description: 'Warm 1-sentence nudge showing what banking this amount does for their dream goal.',
              },
            },
            required: [
              'product_name',
              'price_inr',
              'merchant_or_category',
              'days_delayed',
              'sass_roast',
              'encouragement',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // 3. AI "Future-Self" Tempting Phone Notification Copywriter
  app.post('/api/ai/tempting-nudge', async (req: Request, res: Response) => {
    try {
      const { goal, recentSkips } = req.body as {
        goal?: {
          name: string;
          targetAmount: number;
          savedAmount: number;
          currentLevel: number;
          nextLevelName: string;
          nextLevelAmount: number;
          daysRemaining: number;
        };
        recentSkips?: string[];
      };

      if (!goal) {
        res.status(400).json({ error: 'Active goal context is required.' });
        return;
      }

      const amountToNext = Math.max(0, Math.round(goal.nextLevelAmount - goal.savedAmount));
      const skipsContext =
        Array.isArray(recentSkips) && recentSkips.length > 0
          ? `- Recent impulses they skipped: ${recentSkips.slice(0, 3).join(', ')}`
          : '- Recent impulses: daily coffees, food delivery, or impulse online carts';

      const ai = getAI();
      const response = await generateWithRetryAndFallback(ai, {
        contents: `Write a vivid, emotionally persuasive lock-screen push notification for a user saving toward "${goal.name}".
Current stats:
- Saved so far: ₹${goal.savedAmount.toLocaleString('en-IN')} / ₹${goal.targetAmount.toLocaleString('en-IN')}
- Current Saga Level: Level ${goal.currentLevel}
- Next Milestone: "${goal.nextLevelName}" (needs ₹${amountToNext.toLocaleString('en-IN')} more)
- Days left to target date: ${goal.daysRemaining} days
${skipsContext}

Make the notification feel personal, sensory (sights, sounds, feeling of owning/experiencing "${goal.name}"), and motivating while referencing everyday temptations (like iced coffee, late-night Zomato/Swiggy, or impulse shopping carts). Suggest a concrete realistic skip amount in INR.`,
        config: {
          systemInstruction:
            'You are SkipSip’s Future-Self Notification Copywriter. Craft punchy, sensory, warm push notifications that make saving feel irresistible.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: {
                type: Type.STRING,
                description: 'Short catchy push notification title (under 48 chars).',
              },
              body: {
                type: Type.STRING,
                description: 'Vivid 1-2 sentence sensory lock-screen message.',
              },
              sensory_hook: {
                type: Type.STRING,
                description: 'Short vivid imagery phrase about achieving the dream goal.',
              },
              suggested_skip_amount: {
                type: Type.NUMBER,
                description: 'Suggested realistic skip amount in INR (e.g. 350 or 400).',
              },
            },
            required: ['title', 'body', 'sensory_hook', 'suggested_skip_amount'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // 4. AI 7-Day Catch-Up Micro-Challenge Coach
  app.post('/api/ai/catchup-coach', async (req: Request, res: Response) => {
    try {
      const { goal } = req.body as {
        goal?: {
          name: string;
          targetAmount: number;
          savedAmount: number;
          daysRemaining: number;
          dailyPaceNeeded: number;
          actualDailyPace: number;
        };
      };

      if (!goal) {
        res.status(400).json({ error: 'Goal details are required.' });
        return;
      }

      const remaining = Math.max(0, goal.targetAmount - goal.savedAmount);
      const ai = getAI();
      const response = await generateWithRetryAndFallback(ai, {
        contents: `The user is saving for "${goal.name}" with ₹${remaining.toLocaleString('en-IN')} remaining and ${goal.daysRemaining} days left.
Their required pace is ₹${Math.round(goal.dailyPaceNeeded).toLocaleString('en-IN')}/day, while their recent pace is ₹${Math.round(goal.actualDailyPace).toLocaleString('en-IN')}/day.

Create an encouraging summary (never scolding, warm and upbeat) and 3 personalized, bite-sized 7-day micro-challenges tailored to everyday urban Indian spending habits (coffee/chai runs, food delivery fees, cab vs metro, impulse cart cooldowns, weekend treats).`,
        config: {
          systemInstruction:
            'You are SkipSip’s Micro-Challenge Coach. Keep challenges practical, fun, achievable, and grounded in realistic ₹ savings.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              encouragement_summary: {
                type: Type.STRING,
                description: 'Warm 1-2 sentence pep talk explaining how a 7-day sprint closes the gap.',
              },
              challenges: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    title: { type: Type.STRING, description: 'Catchy short challenge title.' },
                    description: { type: Type.STRING, description: '1-sentence actionable rule.' },
                    daily_savings_inr: { type: Type.NUMBER },
                    duration_days: { type: Type.INTEGER },
                    total_impact_inr: { type: Type.NUMBER },
                    icon_hint: {
                      type: Type.STRING,
                      description: 'One of: coffee, delivery, transit, shopping, cooking',
                    },
                  },
                  required: [
                    'id',
                    'title',
                    'description',
                    'daily_savings_inr',
                    'duration_days',
                    'total_impact_inr',
                    'icon_hint',
                  ],
                },
              },
            },
            required: ['encouragement_summary', 'challenges'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : { server: httpServer },
        watch: hmrDisabled ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`SkipSip server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SkipSip server:', err);
  process.exit(1);
});
