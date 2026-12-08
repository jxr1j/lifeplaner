import type { DayKey, DayPart, Entry, Frequency, Habit, HabitKind, Pause, TimeSession, Weekday } from '../db/types';
import { addDays, weekday, weekDays } from '../lib/days';
import { formatDuration, formatNumber } from '../lib/format';

export const KIND_LABELS: Record<HabitKind, string> = {
  check: 'Abhaken',
  number: 'Zahl',
  time: 'Zeit',
  quit: 'Ablegen',
};

export const DAY_PARTS: { id: DayPart; label: string }[] = [
  { id: 'morning', label: 'Morgen' },
  { id: 'day', label: 'Tagsüber' },
  { id: 'evening', label: 'Abend' },
  { id: 'any', label: 'Jederzeit' },
];

export const WEEKDAY_SHORT: Record<Weekday, string> = { 1: 'Mo', 2: 'Di', 3: 'Mi', 4: 'Do', 5: 'Fr', 6: 'Sa', 7: 'So' };

export const HABIT_COLORS: Record<string, string> = {
  indigo: '#6366f1',
  sky: '#0ea5e9',
  teal: '#14b8a6',
  green: '#22c55e',
  lime: '#84cc16',
  amber: '#f59e0b',
  orange: '#f97316',
  red: '#ef4444',
  pink: '#ec4899',
  violet: '#a855f7',
};

export function habitColor(habit: Pick<Habit, 'color'>): string {
  return HABIT_COLORS[habit.color] ?? HABIT_COLORS.indigo;
}

/** Habits whose goal is measured per week (streaks count weeks). */
export function isWeekly(f: Frequency): f is Extract<Frequency, { type: 'timesPerWeek' | 'weeklySum' }> {
  return f.type === 'timesPerWeek' || f.type === 'weeklySum';
}

/** Weekday habits are only due on their days; all others can be done on any day. */
export function isScheduled(habit: Habit, date: DayKey): boolean {
  return habit.frequency.type !== 'weekdays' || habit.frequency.days.includes(weekday(date));
}

/** Shown in the day view: not archived, already started, and due on that day (quit habits: every day). */
export function isVisibleOn(habit: Habit, date: DayKey): boolean {
  if (habit.archivedAt || date < habit.startDate) return false;
  return habit.kind === 'quit' || isScheduled(habit, date);
}

/** Daily target (check: 1). Undefined for weekly sums, where only the week counts. */
export function dayTarget(habit: Habit): number | undefined {
  if (habit.kind === 'check') return 1;
  if (habit.frequency.type === 'weeklySum') return undefined;
  return habit.target && habit.target > 0 ? habit.target : undefined;
}

/** A day counts as done: ticked, or the daily target reached (without a target: any value). */
export function isDayDone(habit: Habit, value: number): boolean {
  const t = dayTarget(habit);
  return t === undefined ? value > 0 : value >= t;
}

export type PausePredicate = (date: DayKey) => boolean;

/** Global pauses and the habit's own pauses. */
export function pausePredicate(habitId: string, pauses: Pause[]): PausePredicate {
  const relevant = pauses.filter((p) => p.habitId === null || p.habitId === habitId);
  if (relevant.length === 0) return () => false;
  return (date) => relevant.some((p) => p.from <= date && date <= p.to);
}

/** Values per day: check = 1, number = value, time = seconds of all sessions that day. */
export function buildValues(habit: Habit, entries: Entry[], sessions: TimeSession[]): Map<DayKey, number> {
  const values = new Map<DayKey, number>();
  if (habit.kind === 'time') {
    for (const s of sessions) if (s.habitId === habit.id) values.set(s.date, (values.get(s.date) ?? 0) + s.duration);
  } else {
    for (const e of entries) if (e.habitId === habit.id && e.value > 0) values.set(e.date, e.value);
  }
  return values;
}

export interface WeekProgress {
  monday: DayKey;
  value: number;
  /** target after removing paused days (and days before the start) */
  target: number;
  /** the full weekly target */
  fullTarget: number;
  activeDays: number;
  /** all days paused or before the start: the week does not count */
  skipped: boolean;
  done: boolean;
}

function proratedTarget(habit: Habit, full: number, activeDays: number): number {
  if (activeDays >= 7) return full;
  const raw = (full * activeDays) / 7;
  if (habit.frequency.type === 'timesPerWeek') return Math.ceil(raw);
  if (habit.kind === 'time') return Math.max(60, Math.round(raw / 60) * 60);
  return Math.round(raw * 10) / 10;
}

/**
 * Progress of a weekly goal. timesPerWeek counts done days, weeklySum adds the values.
 * Paused days (and days before the start) reduce the target proportionally.
 */
export function weekProgress(habit: Habit, monday: DayKey, values: Map<DayKey, number>, isPaused: PausePredicate): WeekProgress {
  const days = weekDays(monday).filter((d) => d >= habit.startDate);
  const activeDays = days.filter((d) => !isPaused(d)).length;
  const f = habit.frequency;
  let value = 0;
  let fullTarget = 0;
  if (f.type === 'timesPerWeek') {
    value = days.filter((d) => isDayDone(habit, values.get(d) ?? 0)).length;
    fullTarget = f.times;
  } else {
    value = days.reduce((sum, d) => sum + (values.get(d) ?? 0), 0);
    fullTarget = habit.target ?? 0;
  }
  const target = proratedTarget(habit, fullTarget, activeDays);
  const skipped = activeDays === 0 || fullTarget <= 0;
  return { monday, value, target, fullTarget, activeDays, skipped, done: !skipped && value >= target };
}

/** "1 h 20", "6’500 Schritte", "✓" */
export function formatValue(habit: Habit, value: number): string {
  if (habit.kind === 'time') return formatDuration(value);
  if (habit.kind === 'number') return `${formatNumber(value, 2)}${habit.unit ? ` ${habit.unit}` : ''}`;
  return value > 0 ? '✓' : '–';
}

/** "1 h 20 von 2 h diese Woche", "2 von 3× diese Woche" */
export function weekProgressLabel(habit: Habit, wp: WeekProgress, thisWeek = true): string {
  const when = thisWeek ? ' diese Woche' : '';
  // shortened by pauses or a start during the week
  const partial = wp.target < wp.fullTarget ? ' (anteilig)' : '';
  if (habit.frequency.type === 'timesPerWeek') return `${wp.value} von ${wp.target}×${when}${partial}`;
  if (habit.kind === 'time') return `${formatDuration(wp.value)} von ${formatDuration(wp.target)}${when}${partial}`;
  return `${formatNumber(wp.value, 2)} von ${formatNumber(wp.target, 2)}${habit.unit ? ` ${habit.unit}` : ''}${when}${partial}`;
}

/** "Täglich", "3× pro Woche", "Mo, Mi, Fr", "2 h pro Woche" */
export function frequencyLabel(habit: Habit): string {
  const f = habit.frequency;
  switch (f.type) {
    case 'daily':
      return 'Täglich';
    case 'timesPerWeek':
      return `${f.times}× pro Woche`;
    case 'weekdays':
      return [...f.days].sort().map((d) => WEEKDAY_SHORT[d]).join(', ');
    case 'weeklySum':
      return `${habit.target !== undefined ? formatValue(habit, habit.target) : '–'} pro Woche`;
  }
}

/** Target as text for the day ("Ziel 10’000 Schritte", "Ziel 30 Min."), or undefined. */
export function dayTargetLabel(habit: Habit): string | undefined {
  if (habit.kind === 'check' || habit.kind === 'quit') return undefined;
  const t = dayTarget(habit);
  return t === undefined ? undefined : `Ziel ${formatValue(habit, t)}`;
}

/** Sort by the user's order (drag & drop). */
export function byOrder(a: Habit, b: Habit): number {
  return a.order - b.order || a.createdAt - b.createdAt;
}

export function groupByDayPart(habits: Habit[]): { part: DayPart; label: string; habits: Habit[] }[] {
  return DAY_PARTS.map(({ id, label }) => ({ part: id, label, habits: habits.filter((h) => h.dayPart === id).sort(byOrder) })).filter(
    (g) => g.habits.length > 0,
  );
}

/** Mondays from the week of `from` up to the week of `to`. */
export function mondaysBetween(fromMonday: DayKey, toMonday: DayKey): DayKey[] {
  const out: DayKey[] = [];
  for (let m = fromMonday; m <= toMonday; m = addDays(m, 7)) out.push(m);
  return out;
}

/** Number of days in one week the habit is due (for weekly reference lines of daily goals). */
export function dueDaysPerWeek(habit: Habit): number {
  return habit.frequency.type === 'weekdays' ? habit.frequency.days.length : 7;
}
