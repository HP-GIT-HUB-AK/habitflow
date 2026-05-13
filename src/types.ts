export type HabitType = 'daily' | 'count';

export interface Habit {
  id: string;
  name: string;
  emoji: string;
  color: string;
  type: HabitType;
  target: number;
  reminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
}

export interface Completion {
  id: string;
  habitId: string;
  date: string; // YYYY-MM-DD
  count: number;
}

export interface Challenge {
  id: string;
  name: string;
  habitIds: string[];
  duration: number;
  startDate: string;
  isComplete: boolean;
  rewardClaimed: boolean;
}

export interface AppState {
  habits: Habit[];
  completions: Completion[];
  challenges: Challenge[];
  onboardingComplete: boolean;
}

export type Action =
  | { type: 'LOAD'; payload: AppState }
  | { type: 'COMPLETE_ONBOARDING'; habits: Habit[]; challenge: Challenge }
  | { type: 'ADD_HABIT'; habit: Habit }
  | { type: 'UPDATE_HABIT'; habit: Habit }
  | { type: 'DELETE_HABIT'; habitId: string }
  | { type: 'SET_COMPLETION'; habitId: string; date: string; count: number }
  | { type: 'CREATE_CHALLENGE'; challenge: Challenge }
  | { type: 'COMPLETE_CHALLENGE'; challengeId: string }
  | { type: 'SIMULATE_DAYS'; days: number }
  | { type: 'RESET_ONBOARDING' }
  | { type: 'CLEAR_ALL' };

export const THEME = {
  bg: '#0f172a',
  card: '#1e293b',
  border: '#334155',
  accent: '#818cf8',
  success: '#34d399',
  warning: '#fbbf24',
  danger: '#f87171',
  text: '#f8fafc',
  muted: '#94a3b8',
};

export const COLORS = [
  '#818cf8', '#34d399', '#fb923c', '#f472b6',
  '#60a5fa', '#a78bfa', '#4ade80', '#fbbf24',
];

export const PRESET_HABITS: Omit<Habit, 'id' | 'reminderEnabled' | 'reminderHour' | 'reminderMinute'>[] = [
  { name: 'Morning Exercise', emoji: '🏃', color: '#fb923c', type: 'daily', target: 1 },
  { name: 'Read',             emoji: '📚', color: '#60a5fa', type: 'daily', target: 1 },
  { name: 'Drink Water',      emoji: '💧', color: '#34d399', type: 'count', target: 8 },
  { name: 'Meditate',         emoji: '🧘', color: '#a78bfa', type: 'daily', target: 1 },
  { name: 'Journal',          emoji: '📓', color: '#fbbf24', type: 'daily', target: 1 },
  { name: 'Walk',             emoji: '👟', color: '#4ade80', type: 'daily', target: 1 },
  { name: 'No Social Media',  emoji: '📵', color: '#f472b6', type: 'daily', target: 1 },
  { name: 'Sleep Early',      emoji: '😴', color: '#818cf8', type: 'daily', target: 1 },
  { name: 'Healthy Meal',     emoji: '🥗', color: '#34d399', type: 'count', target: 3 },
  { name: 'Cold Shower',      emoji: '🚿', color: '#60a5fa', type: 'daily', target: 1 },
];

export function uid(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function todayStr(): string {
  return new Date().toISOString().split('T')[0];
}

export function dateStr(d: Date): string {
  return d.toISOString().split('T')[0];
}

export function addDays(dateS: string, n: number): string {
  const d = new Date(dateS + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return dateStr(d);
}

export function subtractDays(n: number): string {
  return addDays(todayStr(), -n);
}

export function friendlyDate(dateS: string): string {
  return new Date(dateS + 'T12:00:00').toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric',
  });
}

export function getCompletionCount(
  completions: Completion[],
  habitId: string,
  date: string,
): number {
  return completions
    .filter(c => c.habitId === habitId && c.date === date)
    .reduce((s, c) => s + c.count, 0);
}

export function isHabitDone(habit: Habit, completions: Completion[], date: string): boolean {
  return getCompletionCount(completions, habit.id, date) >= habit.target;
}

export function challengeDaysComplete(
  challenge: Challenge,
  habits: Habit[],
  completions: Completion[],
): number {
  let count = 0;
  for (let i = 0; i < challenge.duration; i++) {
    const d = addDays(challenge.startDate, i);
    const allDone = challenge.habitIds.every(hid => {
      const h = habits.find(x => x.id === hid);
      return h ? isHabitDone(h, completions, d) : false;
    });
    if (allDone) count++;
  }
  return count;
}
