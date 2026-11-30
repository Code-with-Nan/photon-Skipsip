import React, { useState } from 'react';
import { Check, Flame, Loader2, Plus, Sparkles, Zap } from 'lucide-react';
import type { Goal, MicroChallenge } from '../types';
import { formatINR, getGoalPaceStats } from '../data/sagaData';

interface GeneratedChallenge {
  id: string;
  title: string;
  description: string;
  daily_savings_inr: number;
  duration_days: number;
  total_impact_inr: number;
  icon_hint: string;
}

interface CatchUpCoachPanelProps {
  goal: Goal;
  activeChallenges: MicroChallenge[];
  onAcceptChallenge: (challenge: MicroChallenge) => void;
  onLogChallengeDay: (challengeId: string) => void;
  onError: (msg: string) => void;
}

export const CatchUpCoachPanel: React.FC<CatchUpCoachPanelProps> = ({
  goal,
  activeChallenges,
  onAcceptChallenge,
  onLogChallengeDay,
  onError,
}) => {
  const pace = getGoalPaceStats(goal);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<GeneratedChallenge[]>([]);

  const [usedBackup, setUsedBackup] = useState(false);

  const goalChallenges = activeChallenges.filter((c) => c.goalId === goal.id);

  const fetchChallenges = async () => {
    if (loading) return;
    setLoading(true);
    setUsedBackup(false);
    try {
      const res = await fetch('/api/ai/catchup-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goal: {
            name: goal.name,
            targetAmount: goal.targetAmount,
            savedAmount: goal.savedAmount,
            daysRemaining: pace.daysRemaining,
            dailyPaceNeeded: pace.dailyPaceNeeded,
            actualDailyPace: pace.actualDailyPace,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate micro-challenges.');
      }
      setSummary(data.encouragement_summary || null);
      setSuggestions(Array.isArray(data.challenges) ? data.challenges : []);
    } catch {
      const dailyUnit = Math.max(150, Math.min(450, Math.round(pace.dailyPaceNeeded / 50) * 50 || 250));
      setUsedBackup(true);
      setSummary(
        `A focused 7-day sprint can unlock serious momentum toward ${goal.name}—pick one easy daily swap below!`
      );
      setSuggestions([
        {
          id: 'backup-coffee',
          title: 'Home-Brew Barista Week',
          description: 'Make iced coffee or chai at home instead of ordering out for 7 days.',
          daily_savings_inr: dailyUnit,
          duration_days: 7,
          total_impact_inr: dailyUnit * 7,
          icon_hint: 'coffee',
        },
        {
          id: 'backup-delivery',
          title: 'Zero-Delivery Fee Streak',
          description: 'Cook or pick up meals locally to skip app delivery & surge charges.',
          daily_savings_inr: dailyUnit + 100,
          duration_days: 7,
          total_impact_inr: (dailyUnit + 100) * 7,
          icon_hint: 'delivery',
        },
        {
          id: 'backup-transit',
          title: 'Metro & Walk Commute',
          description: 'Swap surge-priced cabs for metro or walking on short city hops.',
          daily_savings_inr: 200,
          duration_days: 7,
          total_impact_inr: 1400,
          icon_hint: 'transit',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bento-card rounded-3xl p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#18181B] bg-[#DCFCE7]">
            <Flame className="h-4 w-4 text-[#15803D]" />
          </span>
          <div>
            <h3 className="font-display text-lg font-bold text-[#18181B]">
              7-Day Pace Coach
            </h3>
            <p className="text-xs font-medium text-zinc-600">
              {pace.daysRemaining} days left · Need{' '}
              <span className="font-num font-bold text-[#18181B]">
                {formatINR(pace.dailyPaceNeeded)}/day
              </span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchChallenges}
          disabled={loading}
          className={`btn-arcade inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
            pace.isBehindPace
              ? 'bg-[#FACC15] text-[#18181B]'
              : 'bg-[#FFFBF5] text-[#18181B]'
          }`}
        >
          {loading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Building Sprint...
            </>
          ) : (
            <>
              <Zap className="h-3.5 w-3.5 text-[#FF5A36]" />
              {pace.isBehindPace ? 'Fix My Pace' : 'Boost Pace'}
            </>
          )}
        </button>
      </div>

      {/* Friendly Pace Status Note */}
      {pace.isBehindPace && suggestions.length === 0 && (
        <div className="mt-3 rounded-2xl border-2 border-[#18181B] bg-[#FEF9C3] px-3.5 py-2.5 text-xs font-semibold text-[#18181B]">
          Current pace is{' '}
          <span className="font-num font-bold">{formatINR(pace.actualDailyPace)}/day</span>. Tap{' '}
          <strong>Fix My Pace</strong> for 3 fun 7-day micro-challenges to catch up effortlessly!
        </div>
      )}

      {/* Generated Suggestions */}
      {summary && (
        <div className="mt-3 rounded-2xl border-2 border-[#18181B] bg-[#FFFBF5] p-3 text-xs font-semibold text-zinc-800">
          <div className="flex items-start gap-2">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#FF5A36]" />
            <span>{summary}</span>
          </div>
          {usedBackup && (
            <div className="mt-2 inline-flex items-center gap-1 rounded-md border border-[#18181B] bg-[#FEF9C3] px-2 py-0.5 text-[10px] font-bold text-[#18181B]">
              <Zap className="h-3 w-3 text-[#FF5A36]" />
              Quick Pace Backup
            </div>
          )}
        </div>
      )}

      {suggestions.length > 0 && (
        <div className="mt-3 space-y-2.5">
          {suggestions.map((s) => {
            const alreadyAccepted = goalChallenges.some((c) => c.title === s.title);
            return (
              <div
                key={s.id + s.title}
                className="flex flex-col justify-between gap-2.5 rounded-2xl border-2 border-[#18181B] bg-[#FFFBF5] p-3 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold text-[#18181B]">
                    {s.title}
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-600">{s.description}</p>
                  <p className="mt-1 font-num text-xs font-bold text-[#15803D]">
                    +{formatINR(s.daily_savings_inr)}/day · {s.duration_days} days ={' '}
                    {formatINR(s.total_impact_inr)}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={alreadyAccepted}
                  onClick={() =>
                    onAcceptChallenge({
                      id: `chal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                      goalId: goal.id,
                      title: s.title,
                      description: s.description,
                      dailySavingsInr: s.daily_savings_inr,
                      durationDays: s.duration_days,
                      totalImpactInr: s.total_impact_inr,
                      iconHint: s.icon_hint,
                      completedDays: 0,
                      acceptedAt: new Date().toISOString(),
                    })
                  }
                  className="btn-arcade inline-flex items-center justify-center gap-1 rounded-xl bg-[#22C55E] px-3 py-2 text-xs font-bold text-[#18181B] whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-default disabled:bg-zinc-200 disabled:text-zinc-500"
                >
                  {alreadyAccepted ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Active
                    </>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5" />
                      Accept
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Active Micro-Challenges Tracker */}
      {goalChallenges.length > 0 && (
        <div className="mt-4 space-y-2.5">
          <div className="text-xs font-bold text-zinc-500">
            Active Micro-Challenges ({goalChallenges.length})
          </div>
          {goalChallenges.map((ch) => {
            const done = ch.completedDays >= ch.durationDays;
            return (
              <div
                key={ch.id}
                className="rounded-2xl border-2 border-[#18181B] bg-[#DCFCE7]/50 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-[#18181B]">
                    {ch.title}
                  </span>
                  <span className="font-num text-xs font-bold text-[#15803D]">
                    {ch.completedDays}/{ch.durationDays} days
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-3">
                  <div className="flex flex-1 gap-1">
                    {Array.from({ length: ch.durationDays }).map((_, i) => (
                      <div
                        key={i}
                        className={`h-2.5 flex-1 rounded-full border border-[#18181B] ${
                          i < ch.completedDays ? 'bg-[#22C55E]' : 'bg-white'
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={done}
                    onClick={() => onLogChallengeDay(ch.id)}
                    className="btn-arcade rounded-xl bg-[#FACC15] px-2.5 py-1 text-[11px] font-bold text-[#18181B] whitespace-nowrap shrink-0 cursor-pointer disabled:bg-zinc-200 disabled:text-zinc-500"
                  >
                    {done ? 'Completed!' : `+${formatINR(ch.dailySavingsInr)} Day`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
