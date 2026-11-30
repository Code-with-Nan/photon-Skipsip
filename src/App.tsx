import React, { useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Camera,
  Check,
  CheckCircle2,
  Coffee,
  Flame,
  Pencil,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
  X,
} from 'lucide-react';
import type { AppState, Goal, MicroChallenge, NudgePreview, SagaLevel, SavedLog } from './types';
import {
  SAGA_LEVELS,
  createFreshGuestState,
  createJudgeDemoState,
  formatINR,
  getGoalProgressPct,
  getNextLockedLevel,
  getUnlockedLevelCount,
} from './data/sagaData';
import { playCoinChime, playLevelUpFanfare } from './utils/sound';
import { BrandLogo } from './components/BrandLogo';
import { PWAInstallButton } from './components/PWAInstallButton';
import { GoalIcon } from './components/GoalIcon';
import { SagaMap } from './components/SagaMap';
import { TalkToSaveBar } from './components/TalkToSaveBar';
import { ImpulseScannerModal } from './components/ImpulseScannerModal';
import { LockScreenNudgeCard } from './components/LockScreenNudgeCard';
import { CatchUpCoachPanel } from './components/CatchUpCoachPanel';
import { LevelUpModal } from './components/LevelUpModal';
import { GoalManagerModal, type GoalModalTab } from './components/GoalManagerModal';
import { OfflineIndicator } from './components/OfflineIndicator';

const STORAGE_KEY = 'skipsip_state_v1';

function loadInitialState(): AppState {
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AppState;
        if (parsed && Array.isArray(parsed.goals) && parsed.goals.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore corrupted storage
    }
  }
  return createJudgeDemoState();
}

export default function App() {
  const [state, setState] = useState<AppState>(loadInitialState);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [goalModalTab, setGoalModalTab] = useState<GoalModalTab>('create');
  const [inlineSavedInput, setInlineSavedInput] = useState<string | null>(null);
  const [unlockedModal, setUnlockedModal] = useState<{
    level: SagaLevel;
    goal: Goal;
    hypeNote: string | null;
  } | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const openGoalModal = (tab: GoalModalTab) => {
    setGoalModalTab(tab);
    setGoalModalOpen(true);
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6500);
    return () => clearTimeout(t);
  }, [toast]);

  const activeGoal = useMemo(() => {
    return state.goals.find((g) => g.id === state.activeGoalId) ?? state.goals[0];
  }, [state.goals, state.activeGoalId]);

  const nextLevelInfo = useMemo(() => getNextLockedLevel(activeGoal), [activeGoal]);
  const activeGoalLogs = useMemo(
    () => state.logs.filter((l) => l.goalId === activeGoal.id).slice(0, 6),
    [state.logs, activeGoal.id]
  );

  const fireLevelUpConfetti = () => {
    confetti({
      particleCount: 90,
      spread: 75,
      origin: { y: 0.6 },
      colors: ['#FF5A36', '#FACC15', '#22C55E', '#38BDF8'],
    });
    setTimeout(() => {
      confetti({
        particleCount: 55,
        angle: 60,
        spread: 55,
        origin: { x: 0.1, y: 0.65 },
        colors: ['#FF5A36', '#FACC15', '#22C55E'],
      });
      confetti({
        particleCount: 55,
        angle: 120,
        spread: 55,
        origin: { x: 0.9, y: 0.65 },
        colors: ['#FF5A36', '#FACC15', '#38BDF8'],
      });
    }, 180);
  };

  const creditGoalSavings = (
    targetGoalId: string,
    amount: number,
    itemSkipped: string,
    hypeMessage: string,
    source: SavedLog['source']
  ) => {
    const cleanAmount = Math.max(1, Math.round(amount));
    const currentGoal = state.goals.find((g) => g.id === targetGoalId) ?? activeGoal;
    const prevUnlocked = getUnlockedLevelCount(currentGoal);

    const updatedGoal: Goal = {
      ...currentGoal,
      savedAmount: currentGoal.savedAmount + cleanAmount,
    };
    const nextUnlocked = getUnlockedLevelCount(updatedGoal);

    const newLog: SavedLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      goalId: currentGoal.id,
      goalName: currentGoal.name,
      amount: cleanAmount,
      itemSkipped,
      hypeMessage,
      source,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      activeGoalId: currentGoal.id,
      goals: prev.goals.map((g) => (g.id === currentGoal.id ? updatedGoal : g)),
      logs: [newLog, ...prev.logs],
    }));

    playCoinChime();
    setToast({
      type: 'success',
      message: `+${formatINR(cleanAmount)} banked to ${currentGoal.name} · ${hypeMessage}`,
    });

    if (nextUnlocked > prevUnlocked) {
      const newlyUnlockedLevel = SAGA_LEVELS[nextUnlocked - 1];
      setTimeout(() => {
        playLevelUpFanfare();
        fireLevelUpConfetti();
        setUnlockedModal({
          level: newlyUnlockedLevel,
          goal: updatedGoal,
          hypeNote: hypeMessage,
        });
      }, 320);
    }
  };

  const handleTalkToSave = (payload: {
    amount: number;
    item_skipped_or_source: string;
    matched_goal_name: string;
    ai_hype_message: string;
  }) => {
    const matched =
      state.goals.find(
        (g) => g.name.toLowerCase() === payload.matched_goal_name.toLowerCase()
      ) ?? activeGoal;
    creditGoalSavings(
      matched.id,
      payload.amount,
      payload.item_skipped_or_source,
      payload.ai_hype_message,
      'talk'
    );
  };

  const handleActivateJudgeDemo = () => {
    const demo = createJudgeDemoState();
    setState(demo);
    playCoinChime();
    setToast({
      type: 'success',
      message:
        'Judge Demo Mode loaded! MacBook Air M3 is ₹350 away from Level 2 — log a ₹400 skip to trigger confetti!',
    });
  };

  const handleSwitchToGuest = () => {
    const guest = createFreshGuestState();
    setState(guest);
    setToast({
      type: 'success',
      message: 'Switched to a fresh Guest profile. Add your own goals and start climbing!',
    });
  };

  const handleAcceptChallenge = (challenge: MicroChallenge) => {
    setState((prev) => ({
      ...prev,
      activeChallenges: [challenge, ...prev.activeChallenges],
    }));
    playCoinChime();
    setToast({
      type: 'success',
      message: `Challenge accepted: "${challenge.title}"! Log each day to bank ${formatINR(
        challenge.dailySavingsInr
      )}.`,
    });
  };

  const handleLogChallengeDay = (challengeId: string) => {
    const ch = state.activeChallenges.find((c) => c.id === challengeId);
    if (!ch || ch.completedDays >= ch.durationDays) return;

    setState((prev) => ({
      ...prev,
      activeChallenges: prev.activeChallenges.map((c) =>
        c.id === challengeId ? { ...c, completedDays: c.completedDays + 1 } : c
      ),
    }));

    creditGoalSavings(
      ch.goalId,
      ch.dailySavingsInr,
      `${ch.title} (Day ${ch.completedDays + 1})`,
      `Day ${ch.completedDays + 1}/${ch.durationDays} streak complete! Momentum looks good on you.`,
      'challenge'
    );
  };

  const handleNudgeGenerated = (nudge: NudgePreview) => {
    setState((prev) => ({
      ...prev,
      lastNudge: nudge,
    }));
  };

  const handleCreateGoal = (goal: Goal) => {
    const unlockedCount = getUnlockedLevelCount(goal);
    setState((prev) => ({
      ...prev,
      goals: [...prev.goals, goal],
      activeGoalId: goal.id,
    }));
    setInlineSavedInput(null);
    playCoinChime();
    setToast({
      type: 'success',
      message: `Created "${goal.name}" (${formatINR(goal.savedAmount)} / ${formatINR(goal.targetAmount)}). Let the Saga begin!`,
    });
    if (unlockedCount > 0) {
      setTimeout(() => {
        playLevelUpFanfare();
        fireLevelUpConfetti();
      }, 280);
    }
  };

  const handleUpdateGoal = (updatedGoal: Goal) => {
    const existingGoal = state.goals.find((g) => g.id === updatedGoal.id);
    const prevUnlocked = existingGoal ? getUnlockedLevelCount(existingGoal) : 0;
    const nextUnlocked = getUnlockedLevelCount(updatedGoal);

    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => (g.id === updatedGoal.id ? updatedGoal : g)),
      logs: prev.logs.map((l) =>
        l.goalId === updatedGoal.id ? { ...l, goalName: updatedGoal.name } : l
      ),
    }));
    setInlineSavedInput(null);
    playCoinChime();

    setToast({
      type: 'success',
      message: `Updated "${updatedGoal.name}" · ${formatINR(updatedGoal.savedAmount)} of ${formatINR(updatedGoal.targetAmount)} (${Math.round(
        getGoalProgressPct(updatedGoal)
      )}%)`,
    });

    if (nextUnlocked > prevUnlocked) {
      const newlyUnlockedLevel = SAGA_LEVELS[nextUnlocked - 1];
      setTimeout(() => {
        playLevelUpFanfare();
        fireLevelUpConfetti();
        setUnlockedModal({
          level: newlyUnlockedLevel,
          goal: updatedGoal,
          hypeNote: `Updated progress pushed ${updatedGoal.name} straight into Level ${newlyUnlockedLevel.level}!`,
        });
      }, 280);
    }
  };

  const handleSaveInlineAmount = (e: React.FormEvent) => {
    e.preventDefault();
    if (inlineSavedInput === null) return;
    const parsed = Math.max(0, Math.round(Number(inlineSavedInput) || 0));
    handleUpdateGoal({
      ...activeGoal,
      savedAmount: parsed,
    });
  };

  const handleDeleteGoal = (goalId: string) => {
    setState((prev) => {
      if (prev.goals.length <= 1) return prev;
      const remaining = prev.goals.filter((g) => g.id !== goalId);
      const nextActive =
        prev.activeGoalId === goalId ? remaining[0].id : prev.activeGoalId;
      return {
        ...prev,
        goals: remaining,
        activeGoalId: nextActive,
      };
    });
  };

  const totalSavedAllGoals = useMemo(
    () => state.goals.reduce((acc, g) => acc + g.savedAmount, 0),
    [state.goals]
  );

  return (
    <div className="min-h-screen pb-14">
      {/* Top 3-Zone Brand & Quick Switcher Navbar */}
      <header className="sticky top-0 z-40 border-b-2 border-[#18181B] bg-[#FFFBF5]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          {/* Zone 1: Brand Wordmark */}
          <BrandLogo />

          {/* Zone 2: Quick Goal Switcher Pills */}
          <div className="hidden items-center gap-2 overflow-x-auto py-0.5 lg:flex">
            {state.goals.map((g) => {
              const isActive = g.id === activeGoal.id;
              const pct = Math.round(getGoalProgressPct(g));
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    setInlineSavedInput(null);
                    setState((prev) => ({ ...prev, activeGoalId: g.id }));
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl border-2 border-[#18181B] px-3 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                    isActive
                      ? 'bg-[#FF5A36] text-white shadow-[2px_2px_0px_#18181B]'
                      : 'bg-white text-[#18181B] hover:bg-[#FEF9C3]'
                  }`}
                >
                  <GoalIcon icon={g.icon} className="h-3.5 w-3.5" />
                  <span>{g.name}</span>
                  <span className="font-num opacity-90">{pct}%</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => openGoalModal('create')}
              className="btn-arcade inline-flex items-center gap-1 rounded-xl bg-[#22C55E] px-3 py-1.5 text-xs font-bold text-[#18181B] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              New Goal
            </button>
          </div>

          {/* Zone 3: Judge Demo Mode & Install */}
          <div className="flex items-center gap-2.5 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={handleActivateJudgeDemo}
              className="btn-arcade inline-flex items-center gap-1.5 rounded-xl bg-[#FACC15] px-3.5 py-2 text-xs font-bold text-[#18181B] whitespace-nowrap shrink-0 cursor-pointer sm:px-4 sm:text-sm"
            >
              <Target className="h-4 w-4 text-[#FF5A36]" />
              <span>Judge Demo Mode</span>
            </button>
          </div>
        </div>

        {/* Mobile Goal Switcher Row */}
        <div className="flex items-center gap-2 overflow-x-auto border-t border-zinc-200 px-4 py-2 lg:hidden">
          {state.goals.map((g) => {
            const isActive = g.id === activeGoal.id;
            const pct = Math.round(getGoalProgressPct(g));
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  setInlineSavedInput(null);
                  setState((prev) => ({ ...prev, activeGoalId: g.id }));
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border-2 border-[#18181B] px-2.5 py-1 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive ? 'bg-[#FF5A36] text-white' : 'bg-white text-[#18181B]'
                }`}
              >
                <GoalIcon icon={g.icon} className="h-3.5 w-3.5" />
                <span>{g.name}</span>
                <span className="font-num">{pct}%</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => openGoalModal('create')}
            className="inline-flex items-center gap-1 rounded-xl border-2 border-[#18181B] bg-[#22C55E] px-2.5 py-1 text-xs font-bold text-[#18181B] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            New Goal
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        {/* Top Row: Talk-to-Save Logger + Scan Impulse Cart Spotlight */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch">
          <div className="lg:col-span-8">
            <TalkToSaveBar
              goals={state.goals}
              activeGoalId={activeGoal.id}
              onLogSuccess={handleTalkToSave}
              onError={(msg) => setToast({ type: 'error', message: msg })}
            />
          </div>

          <div className="bento-card flex flex-col justify-between rounded-3xl bg-[#E0F2FE] p-5 lg:col-span-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-[#18181B]">
                  Impulse Cart Scanner
                </h2>
                <span className="font-num text-xs font-bold text-zinc-700">
                  Gemini Vision
                </span>
              </div>
              <p className="mt-1 text-xs font-medium text-zinc-700">
                About to order food or check out on Amazon? Scan the screenshot to see the level delay!
              </p>
            </div>
            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="btn-arcade mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#38BDF8] py-3 font-display text-sm font-bold text-[#18181B] cursor-pointer"
            >
              <Camera className="h-4 w-4" />
              Scan Impulse Cart
            </button>
          </div>
        </section>

        {/* AI Hype / Error Toast */}
        {toast && (
          <div
            role="status"
            className={`mt-4 flex items-center justify-between gap-3 rounded-2xl border-2 border-[#18181B] px-4 py-3 shadow-[3px_3px_0px_#18181B] ${
              toast.type === 'success' ? 'bg-[#DCFCE7] text-[#18181B]' : 'bg-red-100 text-red-900'
            }`}
          >
            <div className="flex items-center gap-2.5 text-sm font-bold">
              {toast.type === 'success' ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#15803D]" />
              ) : (
                <Sparkles className="h-5 w-5 shrink-0 text-red-600" />
              )}
              <span>{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 hover:bg-black/10 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Centerpiece Split: Candy Crush Saga Map + Gamified AI Sideboard */}
        <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Centerpiece Saga Map */}
          <div className="lg:col-span-7">
            <SagaMap goal={activeGoal} userName={state.userName} />
          </div>

          {/* Right Sideboard: Goal Vault, Future-Self Nudge, 7-Day Coach, Logs */}
          <div className="space-y-5 lg:col-span-5">
            {/* Goal Vault & Quick Skips Card */}
            <div className="bento-card rounded-3xl p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-zinc-500">
                    Active Dream · {state.mode === 'demo' ? 'Judge Demo Account' : 'Guest Vault'}
                  </p>
                  <h3 className="mt-0.5 font-display text-2xl font-bold text-[#18181B]">
                    {activeGoal.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => openGoalModal('edit')}
                  className="btn-arcade inline-flex items-center gap-1.5 rounded-xl bg-[#FFFBF5] px-3 py-1.5 text-xs font-bold text-[#18181B] hover:bg-[#FEF9C3] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5 text-[#FF5A36]" />
                  Edit Goal
                </button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border-2 border-[#18181B] bg-[#FFFBF5] p-3">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-xs font-semibold text-zinc-500">Banked So Far</p>
                    {inlineSavedInput === null && (
                      <button
                        type="button"
                        onClick={() => setInlineSavedInput(String(activeGoal.savedAmount))}
                        aria-label="Edit saved amount inline"
                        className="rounded-md p-1 text-zinc-500 hover:bg-zinc-200 hover:text-[#18181B] cursor-pointer"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                    )}
                  </div>

                  {inlineSavedInput !== null ? (
                    <form onSubmit={handleSaveInlineAmount} className="mt-1 flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        autoFocus
                        value={inlineSavedInput}
                        onChange={(e) => setInlineSavedInput(e.target.value)}
                        className="h-8 w-full min-w-0 rounded-lg border-2 border-[#18181B] bg-white px-2 font-num text-sm font-bold text-[#18181B] focus:outline-none"
                      />
                      <button
                        type="submit"
                        aria-label="Save amount"
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#18181B] bg-[#22C55E] text-[#18181B] cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setInlineSavedInput(null)}
                        aria-label="Cancel amount edit"
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#18181B] bg-white text-zinc-600 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  ) : (
                    <p className="mt-0.5 font-num text-2xl font-bold text-[#18181B]">
                      {formatINR(activeGoal.savedAmount)}
                    </p>
                  )}
                </div>
                <div className="rounded-2xl border-2 border-[#18181B] bg-[#FEF9C3] p-3">
                  <p className="text-xs font-semibold text-zinc-600">
                    {nextLevelInfo ? `To Level ${nextLevelInfo.level.level}` : 'Goal Status'}
                  </p>
                  <p className="mt-0.5 font-num text-2xl font-bold text-[#FF5A36]">
                    {nextLevelInfo ? formatINR(nextLevelInfo.remainingInr) : '100% Won!'}
                  </p>
                </div>
              </div>

              {/* Instant Quick-Skip Arcade Buttons */}
              <div className="mt-4">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-zinc-600">
                  <Coffee className="h-3.5 w-3.5 text-[#FF5A36]" />
                  1-Tap Quick Impulse Skips
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      creditGoalSavings(
                        activeGoal.id,
                        180,
                        'Iced Matcha / Coffee',
                        'Brewed at home and pocketed ₹180!',
                        'talk'
                      )
                    }
                    className="btn-arcade rounded-xl bg-white py-2 font-num text-xs font-bold text-[#18181B] hover:bg-[#DCFCE7] cursor-pointer"
                  >
                    +₹180 Sip
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      creditGoalSavings(
                        activeGoal.id,
                        400,
                        'Skipped Food Delivery',
                        'Skipped ₹400 delivery craving—massive Saga boost!',
                        'talk'
                      )
                    }
                    className="btn-arcade rounded-xl bg-[#FF5A36] py-2 font-num text-xs font-bold text-white cursor-pointer"
                  >
                    +₹400 Skip
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      creditGoalSavings(
                        activeGoal.id,
                        650,
                        'Skipped Cab / Splurge',
                        'Took transit instead and banked ₹650!',
                        'talk'
                      )
                    }
                    className="btn-arcade rounded-xl bg-[#FACC15] py-2 font-num text-xs font-bold text-[#18181B] cursor-pointer"
                  >
                    +₹650 Ride
                  </button>
                </div>
              </div>

              <div className="mt-3.5 flex items-center justify-between border-t border-zinc-200 pt-2.5 text-xs font-semibold text-zinc-500">
                <span className="inline-flex items-center gap-1">
                  <TrendingUp className="h-3.5 w-3.5 text-[#22C55E]" />
                  Total across {state.goals.length} goals
                </span>
                <span className="font-num font-bold text-[#18181B]">
                  {formatINR(totalSavedAllGoals)}
                </span>
              </div>
            </div>

            {/* Future-Self Tempting Phone Nudge Card */}
            <LockScreenNudgeCard
              goal={activeGoal}
              recentSkips={activeGoalLogs.map((l) => l.itemSkipped)}
              lastNudge={state.lastNudge}
              onNudgeGenerated={handleNudgeGenerated}
              onQuickSkipFromNudge={(amt, label, hype) =>
                creditGoalSavings(activeGoal.id, amt, label, hype, 'nudge')
              }
            />

            {/* 7-Day Catch-Up Micro-Challenge Coach */}
            <CatchUpCoachPanel
              goal={activeGoal}
              activeChallenges={state.activeChallenges}
              onAcceptChallenge={handleAcceptChallenge}
              onLogChallengeDay={handleLogChallengeDay}
              onError={(msg) => setToast({ type: 'error', message: msg })}
            />

            {/* Recent Impulse Skips Ledger */}
            <div className="bento-card rounded-3xl p-5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-[#18181B]">
                  Skipped Impulse Log
                </h3>
                <span className="font-num text-xs font-bold text-zinc-500">
                  {activeGoalLogs.length} recent
                </span>
              </div>

              {activeGoalLogs.length === 0 ? (
                <p className="mt-3 rounded-2xl border-2 border-dashed border-zinc-300 bg-[#FFFBF5] p-4 text-center text-xs text-zinc-500">
                  No skips logged yet for {activeGoal.name}. Log your first skipped latte or order above!
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {activeGoalLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-start justify-between gap-3 rounded-2xl border-2 border-[#18181B] bg-[#FFFBF5] px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <Flame className="h-3.5 w-3.5 shrink-0 text-[#FF5A36]" />
                          <p className="truncate font-display text-sm font-bold text-[#18181B]">
                            {log.itemSkipped}
                          </p>
                        </div>
                        <p className="mt-0.5 text-xs text-zinc-600">
                          {log.hypeMessage}
                        </p>
                      </div>
                      <span className="shrink-0 font-num text-sm font-bold text-[#15803D]">
                        +{formatINR(log.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Modals & Indicators */}
      <ImpulseScannerModal
        isOpen={scannerOpen}
        goal={activeGoal}
        onClose={() => setScannerOpen(false)}
        onBankSkippedPurchase={(amt, item, enc) =>
          creditGoalSavings(activeGoal.id, amt, item, enc, 'scanner')
        }
      />

      <LevelUpModal
        level={unlockedModal?.level ?? null}
        goal={unlockedModal?.goal ?? activeGoal}
        hypeNote={unlockedModal?.hypeNote ?? null}
        onClose={() => setUnlockedModal(null)}
      />

      <GoalManagerModal
        isOpen={goalModalOpen}
        initialTab={goalModalTab}
        goals={state.goals}
        activeGoal={activeGoal}
        mode={state.mode}
        onClose={() => setGoalModalOpen(false)}
        onCreateGoal={handleCreateGoal}
        onUpdateGoal={handleUpdateGoal}
        onDeleteGoal={handleDeleteGoal}
        onSelectGoal={(id) => {
          setInlineSavedInput(null);
          setState((prev) => ({ ...prev, activeGoalId: id }));
        }}
        onSwitchToDemo={handleActivateJudgeDemo}
        onSwitchToGuest={handleSwitchToGuest}
      />

      <OfflineIndicator />
    </div>
  );
}
