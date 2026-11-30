import React, { useState } from 'react';
import { CheckCircle2, Loader2, Send, Sparkles, Zap } from 'lucide-react';
import type { Goal } from '../types';

export interface ParsedLogPayload {
  amount: number;
  item_skipped_or_source: string;
  matched_goal_name: string;
  ai_hype_message: string;
}

interface TalkToSaveBarProps {
  goals: Goal[];
  activeGoalId: string;
  onLogSuccess: (payload: ParsedLogPayload) => void;
  onError: (msg: string) => void;
}

const EXAMPLE_CHIPS = [
  'Skipped ₹400 iced latte & pastry, brewed at home',
  'Skipped ₹280 cab, took metro instead',
  'Saved ₹1,200 freelance design bonus',
];

function smartLocalParse(
  rawText: string,
  goals: Goal[],
  activeGoalId: string
): ParsedLogPayload | null {
  const currencyMatch = rawText.match(/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d+)?)/i);
  const numberMatch = currencyMatch ?? rawText.match(/\b([\d,]+(?:\.\d+)?)\b/);
  if (!numberMatch) return null;

  const parsedAmount = Math.round(Number(numberMatch[1].replace(/,/g, '')));
  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) return null;

  // Match mentioned goal name or fall back to activeGoal
  const lower = rawText.toLowerCase();
  const matchedGoal =
    goals.find((g) => lower.includes(g.name.toLowerCase())) ??
    goals.find((g) => g.id === activeGoalId) ??
    goals[0];

  // Clean up remaining text into a crisp item description
  const cleanedDesc = rawText
    .replace(numberMatch[0], ' ')
    .replace(/\b(skipped|skip|saved|save|banked|bank|logged|log|for|my|the|a|an)\b/gi, ' ')
    .replace(/[₹,]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const itemLabel =
    cleanedDesc.length >= 2
      ? cleanedDesc.charAt(0).toUpperCase() + cleanedDesc.slice(1, 56)
      : 'Skipped Impulse';

  return {
    amount: parsedAmount,
    item_skipped_or_source: itemLabel,
    matched_goal_name: matchedGoal?.name ?? 'Dream Goal',
    ai_hype_message: `Awesome discipline! Banked ₹${parsedAmount.toLocaleString('en-IN')} from "${itemLabel}" straight into ${matchedGoal?.name ?? 'your goal'}.`,
  };
}

export const TalkToSaveBar: React.FC<TalkToSaveBarProps> = ({
  goals,
  activeGoalId,
  onLogSuccess,
  onError,
}) => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [parserBadge, setParserBadge] = useState<'ai' | 'local' | null>(null);

  const submitText = async (textToSubmit: string) => {
    const trimmed = textToSubmit.trim();
    if (!trimmed || loading) return;
    setLoading(true);
    setParserBadge(null);

    try {
      const res = await fetch('/api/ai/parse-log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input: trimmed,
          goals: goals.map((g) => ({
            id: g.id,
            name: g.name,
            targetAmount: g.targetAmount,
            savedAmount: g.savedAmount,
          })),
        }),
      });

      let data: Record<string, unknown> = {};
      try {
        data = await res.json();
      } catch {
        data = {};
      }

      if (res.ok && typeof data.amount === 'number' && data.amount > 0) {
        setInput('');
        setParserBadge('ai');
        onLogSuccess(data as unknown as ParsedLogPayload);
        return;
      }

      // If AI couldn't respond or failed (e.g. 503/high demand), run zero-fail local regex parser
      const localResult = smartLocalParse(trimmed, goals, activeGoalId);
      if (localResult) {
        setInput('');
        setParserBadge('local');
        onLogSuccess(localResult);
        return;
      }

      onError('Please include a rupee amount like "Skipped ₹400 coffee" so we can bank it.');
    } catch {
      // Network or transient error -> zero-fail local regex parser
      const localResult = smartLocalParse(trimmed, goals, activeGoalId);
      if (localResult) {
        setInput('');
        setParserBadge('local');
        onLogSuccess(localResult);
      } else {
        onError('Please include a rupee amount like "Skipped ₹400 coffee" so we can bank it.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitText(input);
  };

  return (
    <div className="bento-card rounded-3xl p-4 sm:p-5">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border-2 border-[#18181B] bg-[#FACC15]">
            <Sparkles className="h-4 w-4 text-[#18181B]" />
          </span>
          <h2 className="font-display text-lg font-bold text-[#18181B]">
            Talk-to-Save Logger
          </h2>
        </div>

        {parserBadge === 'local' ? (
          <span className="inline-flex items-center gap-1 rounded-lg border border-[#18181B] bg-[#FEF9C3] px-2.5 py-0.5 text-[11px] font-bold text-[#18181B]">
            <Zap className="h-3 w-3 text-[#FF5A36]" />
            Logged via Quick Smart Parser
          </span>
        ) : parserBadge === 'ai' ? (
          <span className="inline-flex items-center gap-1 rounded-lg border border-[#18181B] bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-bold text-[#15803D]">
            <CheckCircle2 className="h-3 w-3" />
            Parsed with Gemini AI
          </span>
        ) : (
          <span className="text-xs font-medium text-zinc-500">
            Natural language · Auto-matched to your active goal
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={loading}
          placeholder='e.g. "Skipped ₹400 iced latte, brewed at home" or "Saved ₹1,200 freelance bonus"'
          className="h-12 flex-1 rounded-2xl border-2 border-[#18181B] bg-[#FFFBF5] px-4 text-sm font-medium text-[#18181B] placeholder:text-zinc-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF5A36]"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="btn-arcade inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#FF5A36] px-6 text-sm font-bold text-white whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-55"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Banking...
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              Log &amp; Level Up
            </>
          )}
        </button>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-zinc-500">Quick try:</span>
        {EXAMPLE_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            disabled={loading}
            onClick={() => setInput(chip)}
            className="rounded-xl border border-zinc-300 bg-[#FFFBF5] px-2.5 py-1 text-xs font-medium text-zinc-700 transition-colors hover:border-[#18181B] hover:bg-[#FEF9C3] cursor-pointer"
          >
            {chip}
          </button>
        ))}
      </div>
    </div>
  );
};
