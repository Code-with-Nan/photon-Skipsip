export type GoalIconKey = 'laptop' | 'surf' | 'shield' | 'bike' | 'camera' | 'flight' | 'sparkles';

export interface SagaLevel {
  level: number;
  pct: number;
  title: string;
  subtitle: string;
  zone: 'meadow' | 'canyon' | 'summit';
}

export interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
  targetDate: string; // YYYY-MM-DD
  createdAt: string; // ISO date
  icon: GoalIconKey;
  color: string;
}

export interface SavedLog {
  id: string;
  goalId: string;
  goalName: string;
  amount: number;
  itemSkipped: string;
  hypeMessage: string;
  source: 'talk' | 'scanner' | 'nudge' | 'challenge';
  createdAt: string;
}

export interface MicroChallenge {
  id: string;
  goalId: string;
  title: string;
  description: string;
  dailySavingsInr: number;
  durationDays: number;
  totalImpactInr: number;
  iconHint: string;
  completedDays: number;
  acceptedAt: string;
}

export interface NudgePreview {
  title: string;
  body: string;
  sensoryHook: string;
  suggestedSkipAmount: number;
  goalName: string;
  generatedAt: string;
}

export interface CartScanResult {
  product_name: string;
  price_inr: number;
  merchant_or_category: string;
  days_delayed: number;
  sass_roast: string;
  encouragement: string;
}

export interface AppState {
  mode: 'demo' | 'guest';
  userName: string;
  goals: Goal[];
  activeGoalId: string;
  logs: SavedLog[];
  activeChallenges: MicroChallenge[];
  lastNudge: NudgePreview | null;
}
