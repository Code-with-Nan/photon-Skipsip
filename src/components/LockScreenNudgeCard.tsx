import React, { useEffect, useState } from 'react';
import {
  Bell,
  BellRing,
  Check,
  CheckCircle2,
  Copy,
  Info,
  Loader2,
  Smartphone,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Goal, NudgePreview } from '../types';
import {
  formatINR,
  getGoalPaceStats,
  getGoalProgressPct,
  getNextLockedLevel,
  getUnlockedLevelCount,
} from '../data/sagaData';
import { playCoinChime } from '../utils/sound';

interface LockScreenNudgeCardProps {
  goal: Goal;
  recentSkips: string[];
  lastNudge: NudgePreview | null;
  onNudgeGenerated: (nudge: NudgePreview) => void;
  onQuickSkipFromNudge: (amount: number, itemLabel: string, hypeMessage: string) => void;
}

function buildFallbackNudge(goal: Goal, recentSkips: string[]): NudgePreview {
  const pct = Math.round(getGoalProgressPct(goal));
  const nextLvl = getNextLockedLevel(goal);
  const amountToNext = nextLvl ? nextLvl.remainingInr : Math.max(0, goal.targetAmount - goal.savedAmount);
  const suggestedSkip = amountToNext > 0 && amountToNext <= 500 ? Math.max(150, amountToNext) : 350;
  const recentRef = recentSkips[0] ? `after skipping ${recentSkips[0].toLowerCase()}` : 'by skipping tonight’s delivery';

  return {
    title: `Future-Self Check-In: ${goal.name}`,
    body: `You're already ${pct}% toward your ${goal.name} (${formatINR(goal.savedAmount)} of ${formatINR(
      goal.targetAmount
    )}). Skip a ₹${suggestedSkip} impulse right now ${recentRef} and watch your Saga pin climb!`,
    sensoryHook: `Picture yourself enjoying your ${goal.name} with zero buyer’s remorse—just ${formatINR(
      amountToNext || suggestedSkip
    )} from your next milestone.`,
    suggestedSkipAmount: suggestedSkip,
    goalName: goal.name,
    generatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
}

export const LockScreenNudgeCard: React.FC<LockScreenNudgeCardProps> = ({
  goal,
  recentSkips,
  lastNudge,
  onNudgeGenerated,
  onQuickSkipFromNudge,
}) => {
  const [loading, setLoading] = useState(false);
  const [soundVibeOn, setSoundVibeOn] = useState(true);
  const [pulseActive, setPulseActive] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [permissionState, setPermissionState] = useState<string>(
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );
  const [statusNote, setStatusNote] = useState<{
    tone: 'success' | 'info';
    text: string;
  } | null>(null);

  const isInIframe =
    typeof window !== 'undefined' ? window.self !== window.top : false;

  useEffect(() => {
    if (!pulseActive) return;
    const timer = setTimeout(() => setPulseActive(false), 1200);
    return () => clearTimeout(timer);
  }, [pulseActive]);

  const triggerSensoryFeedback = () => {
    setPulseActive(true);
    if (!soundVibeOn) return;
    playCoinChime();
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate([90, 45, 120]);
      } catch {
        // ignore vibration restrictions
      }
    }
  };

  const dispatchBrowserNotification = async (preview: NudgePreview): Promise<boolean> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return false;
    }
    if (Notification.permission !== 'granted') {
      return false;
    }

    const notifTitle = preview.title;
    const notifOptions: NotificationOptions & { vibrate?: number[]; renotify?: boolean } = {
      body: `${preview.goalName}: ${preview.body}`,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: 'skipsip-future-nudge',
      renotify: true,
      vibrate: soundVibeOn ? [100, 50, 120] : undefined,
    };

    try {
      if ('serviceWorker' in navigator) {
        const reg =
          (await navigator.serviceWorker.getRegistration()) ||
          (await Promise.race([
            navigator.serviceWorker.ready,
            new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), 600)),
          ]));
        if (reg && typeof reg.showNotification === 'function') {
          await reg.showNotification(notifTitle, notifOptions);
          return true;
        }
      }
    } catch {
      // Fall through to window.Notification
    }

    try {
      new Notification(notifTitle, notifOptions);
      return true;
    } catch {
      return false;
    }
  };

  const triggerTemptingNudge = async () => {
    if (loading) return;
    setLoading(true);
    setStatusNote(null);

    // Request permission immediately inside user gesture if currently 'default'
    let latestPerm =
      typeof window !== 'undefined' && 'Notification' in window
        ? Notification.permission
        : 'unsupported';

    if (latestPerm === 'default' && typeof window !== 'undefined' && 'Notification' in window) {
      try {
        latestPerm = await Notification.requestPermission();
        setPermissionState(latestPerm);
      } catch {
        // Restricted iframe may block requestPermission
      }
    }

    const currentLevel = getUnlockedLevelCount(goal);
    const nextLvl = getNextLockedLevel(goal);
    const pace = getGoalPaceStats(goal);

    let preview: NudgePreview;
    try {
      const res = await fetch('/api/ai/tempting-nudge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goal: {
            name: goal.name,
            targetAmount: goal.targetAmount,
            savedAmount: goal.savedAmount,
            currentLevel,
            nextLevelName: nextLvl ? nextLvl.level.title : 'Crown Peak Master',
            nextLevelAmount: nextLvl ? nextLvl.thresholdAmount : goal.targetAmount,
            daysRemaining: pace.daysRemaining,
          },
          recentSkips,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gemini nudge error');
      }

      preview = {
        title: data.title,
        body: data.body,
        sensoryHook: data.sensory_hook,
        suggestedSkipAmount: Number(data.suggested_skip_amount) || 350,
        goalName: goal.name,
        generatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
    } catch {
      preview = buildFallbackNudge(goal, recentSkips);
    }

    onNudgeGenerated(preview);
    triggerSensoryFeedback();

    const dispatched = await dispatchBrowserNotification(preview);

    if (dispatched) {
      setStatusNote({
        tone: 'success',
        text: 'Phone/browser notification delivered! Check your notification tray.',
      });
    } else if (latestPerm === 'denied') {
      setStatusNote({
        tone: 'info',
        text: 'Notifications are blocked in browser settings. Enable them or copy the link below to open in your phone browser.',
      });
    } else if (isInIframe || latestPerm === 'unsupported' || latestPerm === 'default') {
      setStatusNote({
        tone: 'info',
        text: "Open this app URL in your phone's mobile browser and allow notifications to receive phone alerts.",
      });
    }

    setLoading(false);
  };

  const handleCopyPhoneLink = async () => {
    const url = typeof window !== 'undefined' ? window.location.origin : '';
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopiedLink(true);
      } finally {
        document.body.removeChild(textarea);
      }
    }
    setTimeout(() => setCopiedLink(false), 2500);
  };

  return (
    <div className="bento-card rounded-3xl p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#18181B] bg-[#FACC15]">
            <BellRing className="h-4 w-4 text-[#18181B]" />
          </span>
          <div>
            <h3 className="font-display text-lg font-bold text-[#18181B]">
              Future-Self Phone Nudge
            </h3>
            <p className="text-xs font-medium text-zinc-600">
              Web Push + Lock-Screen Preview
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setSoundVibeOn((v) => !v)}
          title={soundVibeOn ? 'Sound & vibration enabled' : 'Sound & vibration muted'}
          className={`inline-flex items-center gap-1 rounded-xl border-2 border-[#18181B] px-2.5 py-1 text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
            soundVibeOn ? 'bg-[#DCFCE7] text-[#18181B]' : 'bg-zinc-100 text-zinc-600'
          }`}
        >
          {soundVibeOn ? (
            <>
              <Volume2 className="h-3.5 w-3.5 text-[#15803D]" />
              Sound On
            </>
          ) : (
            <>
              <VolumeX className="h-3.5 w-3.5" />
              Muted
            </>
          )}
        </button>
      </div>

      {/* Primary Nudge Trigger + Copy Link for Phone */}
      <div className="mt-3.5 flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={triggerTemptingNudge}
          disabled={loading}
          className="btn-arcade flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#FF5A36] px-4 py-2.5 text-sm font-bold text-white cursor-pointer disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Crafting Nudge...
            </>
          ) : (
            <>
              <Bell className="h-4 w-4" />
              Send Tempting Nudge to Phone
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleCopyPhoneLink}
          className="btn-arcade inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[#FFFBF5] px-3.5 py-2.5 text-xs font-bold text-[#18181B] whitespace-nowrap shrink-0 hover:bg-[#FEF9C3] cursor-pointer"
        >
          {copiedLink ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#15803D]" />
              Copied URL!
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-[#FF5A36]" />
              Copy Link for Phone
            </>
          )}
        </button>
      </div>

      {/* Permission & Delivery Status Note */}
      {statusNote ? (
        <div
          className={`mt-2.5 flex items-start gap-2 rounded-xl border border-[#18181B]/30 px-3 py-2 text-xs font-medium ${
            statusNote.tone === 'success'
              ? 'bg-[#DCFCE7] text-[#15803D]'
              : 'bg-[#FEF9C3] text-[#18181B]'
          }`}
        >
          {statusNote.tone === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          ) : (
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FF5A36]" />
          )}
          <span>{statusNote.text}</span>
        </div>
      ) : (
        permissionState === 'granted' && (
          <p className="mt-2 flex items-center justify-center gap-1 text-xs font-semibold text-[#15803D]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Browser notifications permitted
          </p>
        )
      )}

      {/* Interactive iPhone/Android Lock-Screen Notification Preview Card */}
      {lastNudge ? (
        <div
          className={`mt-3.5 rounded-2xl border-2 border-[#18181B] bg-[#18181B] p-3.5 text-white transition-all duration-300 ${
            pulseActive ? 'ring-4 ring-[#FF5A36]/55 scale-[1.01]' : ''
          }`}
        >
          <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <Smartphone className="h-3.5 w-3.5 text-[#FACC15]" />
              <span className="font-bold text-white">SkipSip</span>
              <span>· Lock Screen</span>
            </span>
            <span>now · {lastNudge.generatedAt}</span>
          </div>

          <div className="rounded-xl bg-white/10 p-3 backdrop-blur-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-display text-sm font-bold text-[#FACC15]">
                {lastNudge.title}
              </span>
              <span className="rounded-md bg-white/15 px-2 py-0.5 text-[10px] font-bold text-zinc-200">
                Goal: {lastNudge.goalName}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-100">
              {lastNudge.body}
            </p>
            <p className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-[#38BDF8]">
              <Sparkles className="h-3 w-3 shrink-0" />
              {lastNudge.sensoryHook}
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              onQuickSkipFromNudge(
                lastNudge.suggestedSkipAmount,
                `Nudge Skip (${lastNudge.goalName})`,
                `Resisted temptation via Future-Self nudge and banked ${formatINR(
                  lastNudge.suggestedSkipAmount
                )}!`
              )
            }
            className="btn-arcade mt-3 w-full rounded-xl bg-[#22C55E] py-2 text-xs font-bold text-[#18181B] cursor-pointer"
          >
            Answer Nudge: Skip &amp; Bank {formatINR(lastNudge.suggestedSkipAmount)} Now
          </button>
        </div>
      ) : (
        <div className="mt-3.5 rounded-2xl border-2 border-dashed border-zinc-300 bg-[#FFFBF5] p-3.5 text-center text-xs text-zinc-600">
          Tap <strong className="text-[#18181B]">Send Tempting Nudge to Phone</strong> to preview a vivid reminder for{' '}
          <strong className="text-[#18181B]">{goal.name}</strong> and fire a real mobile browser notification.
        </div>
      )}
    </div>
  );
};
