import type { AppState, Goal, SagaLevel } from '../types';

export const SAGA_LEVELS: SagaLevel[] = [
  {
    level: 1,
    pct: 20,
    title: 'First Sip Skipped',
    subtitle: '20% Milestone · Sprout Starter',
    zone: 'meadow',
  },
  {
    level: 2,
    pct: 45,
    title: 'Impulse Slayer',
    subtitle: '45% Milestone · Meadow Runner',
    zone: 'meadow',
  },
  {
    level: 3,
    pct: 70,
    title: 'Halfway Hero',
    subtitle: '70% Milestone · Canyon Climber',
    zone: 'canyon',
  },
  {
    level: 4,
    pct: 95,
    title: 'Final Sprint',
    subtitle: '95% Milestone · Ridge Legend',
    zone: 'canyon',
  },
  {
    level: 5,
    pct: 100,
    title: 'Goal Unlocked Crown',
    subtitle: '100% Milestone · Dream Achieved',
    zone: 'summit',
  },
];

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function getGoalProgressPct(goal: Goal): number {
  if (goal.targetAmount <= 0) return 0;
  return Math.min(100, (goal.savedAmount / goal.targetAmount) * 100);
}

export function getUnlockedLevelCount(goal: Goal): number {
  const pct = getGoalProgressPct(goal);
  return SAGA_LEVELS.filter((lvl) => pct >= lvl.pct).length;
}

export function getNextLockedLevel(goal: Goal): { level: SagaLevel; thresholdAmount: number; remainingInr: number } | null {
  const pct = getGoalProgressPct(goal);
  const next = SAGA_LEVELS.find((lvl) => pct < lvl.pct);
  if (!next) return null;
  const thresholdAmount = Math.ceil((next.pct / 100) * goal.targetAmount);
  const remainingInr = Math.max(0, thresholdAmount - goal.savedAmount);
  return { level: next, thresholdAmount, remainingInr };
}

export function getGoalPaceStats(goal: Goal) {
  const now = new Date();
  const target = new Date(goal.targetDate);
  const created = new Date(goal.createdAt);

  const msPerDay = 1000 * 60 * 60 * 24;
  const daysRemaining = Math.max(1, Math.ceil((target.getTime() - now.getTime()) / msPerDay));
  const daysElapsed = Math.max(1, Math.ceil((now.getTime() - created.getTime()) / msPerDay));

  const remainingAmount = Math.max(0, goal.targetAmount - goal.savedAmount);
  const dailyPaceNeeded = remainingAmount / daysRemaining;
  const actualDailyPace = goal.savedAmount / Math.max(daysElapsed, 14);
  const isBehindPace = remainingAmount > 0 && actualDailyPace < dailyPaceNeeded * 0.92;

  return {
    daysRemaining,
    daysElapsed,
    remainingAmount,
    dailyPaceNeeded,
    actualDailyPace,
    isBehindPace,
  };
}

function addDaysISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function daysAgoISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

export function createJudgeDemoState(): AppState {
  const macbookId = 'goal-macbook-m3';
  const goaId = 'goal-goa-surf';
  const stashId = 'goal-emergency-stash';

  return {
    mode: 'demo',
    userName: 'Aarav (Demo)',
    activeGoalId: macbookId,
    goals: [
      {
        id: macbookId,
        name: 'MacBook Air M3',
        targetAmount: 85000,
        // 45% of 85,000 = ₹38,250. Sitting at ₹37,900 -> literally ₹350 away from Level 2!
        savedAmount: 37900,
        targetDate: addDaysISO(24),
        createdAt: daysAgoISO(45),
        icon: 'laptop',
        color: '#FF5A36',
      },
      {
        id: goaId,
        name: 'Goa Surf Trip',
        targetAmount: 24000,
        savedAmount: 16800,
        targetDate: addDaysISO(18),
        createdAt: daysAgoISO(30),
        icon: 'surf',
        color: '#38BDF8',
      },
      {
        id: stashId,
        name: 'Emergency Stash',
        targetAmount: 50000,
        savedAmount: 11500,
        targetDate: addDaysISO(75),
        createdAt: daysAgoISO(20),
        icon: 'shield',
        color: '#22C55E',
      },
    ],
    logs: [
      {
        id: 'log-demo-1',
        goalId: macbookId,
        goalName: 'MacBook Air M3',
        amount: 420,
        itemSkipped: 'Late-night biryani delivery',
        hypeMessage: 'Cooked Maggi + tossed veggies instead—₹420 closer to that M3 magic!',
        source: 'talk',
        createdAt: daysAgoISO(1),
      },
      {
        id: 'log-demo-2',
        goalId: macbookId,
        goalName: 'MacBook Air M3',
        amount: 310,
        itemSkipped: 'Caramel iced macchiato',
        hypeMessage: 'Home cold brew hit different today! Your M3 fund says cheers.',
        source: 'talk',
        createdAt: daysAgoISO(2),
      },
      {
        id: 'log-demo-3',
        goalId: macbookId,
        goalName: 'MacBook Air M3',
        amount: 1499,
        itemSkipped: 'Impulse sneaker cart',
        hypeMessage: 'Closed the checkout tab like a boss and banked ₹1,499 straight into your laptop dream!',
        source: 'scanner',
        createdAt: daysAgoISO(4),
      },
      {
        id: 'log-demo-4',
        goalId: goaId,
        goalName: 'Goa Surf Trip',
        amount: 850,
        itemSkipped: 'Weekend surge cab rides',
        hypeMessage: 'Metro + walk combo unlocked ₹850 for surf lessons in Ashwem!',
        source: 'talk',
        createdAt: daysAgoISO(5),
      },
    ],
    activeChallenges: [
      {
        id: 'chal-demo-1',
        goalId: macbookId,
        title: 'Home-Brew Mornings',
        description: 'Swap cafe cold coffee for home brew for 7 days straight.',
        dailySavingsInr: 250,
        durationDays: 7,
        totalImpactInr: 1750,
        iconHint: 'coffee',
        completedDays: 3,
        acceptedAt: daysAgoISO(3),
      },
    ],
    lastNudge: null,
  };
}

export function createFreshGuestState(): AppState {
  const starterId = 'goal-starter-dream';
  return {
    mode: 'guest',
    userName: 'Guest Saver',
    activeGoalId: starterId,
    goals: [
      {
        id: starterId,
        name: 'Dream Tech Upgrade',
        targetAmount: 30000,
        savedAmount: 2400,
        targetDate: addDaysISO(45),
        createdAt: daysAgoISO(7),
        icon: 'sparkles',
        color: '#FF5A36',
      },
    ],
    logs: [
      {
        id: 'log-guest-1',
        goalId: starterId,
        goalName: 'Dream Tech Upgrade',
        amount: 2400,
        itemSkipped: 'Weekend impulse splurges',
        hypeMessage: 'Great start! Every skipped sip brings your dream closer.',
        source: 'talk',
        createdAt: daysAgoISO(1),
      },
    ],
    activeChallenges: [],
    lastNudge: null,
  };
}
