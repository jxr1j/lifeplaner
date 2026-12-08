import type { DayKey, Habit } from '../db/types';
import { addDays, daysInMonth, makeDayKey, parseDayKey, weekStart } from '../lib/days';
import { dayTarget, dueDaysPerWeek, isScheduled, mondaysBetween, type PausePredicate } from './habits';
import { completionRate, weekRate, type Rate } from './streaks';

/** Weekly reference for charts: the weekly sum, or the daily target times the due days. */
export function weeklyTarget(habit: Habit): number | undefined {
  const f = habit.frequency;
  if (habit.kind === 'check') return f.type === 'timesPerWeek' ? f.times : dueDaysPerWeek(habit);
  if (!habit.target) return undefined;
  if (f.type === 'weeklySum') return habit.target;
  if (f.type === 'timesPerWeek') return habit.target * f.times;
  return habit.target * dueDaysPerWeek(habit);
}

/** Heatmap intensity 0–4 of a day value (share of the daily target, or of a seventh of the weekly sum). */
export function heatLevel(habit: Habit, value: number): 0 | 1 | 2 | 3 | 4 {
  if (value <= 0) return 0;
  const t = dayTarget(habit) ?? (habit.frequency.type === 'weeklySum' && habit.target ? habit.target / 7 : undefined);
  if (!t) return 4;
  const r = value / t;
  return r >= 1 ? 4 : r >= 0.66 ? 3 : r >= 0.33 ? 2 : 1;
}

export interface PeriodRate {
  key: DayKey;
  label: string;
  rate: Rate;
}

const MONTHS = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

/** Rates of the last `count` weeks (Monday keys), from the habit's first week on. */
export function weeklyRates(habit: Habit, values: Map<DayKey, number>, isPaused: PausePredicate, today: DayKey, count = 12): PeriodRate[] {
  const last = weekStart(today);
  const first = [addDays(last, -7 * (count - 1)), weekStart(habit.startDate)].sort()[1];
  return mondaysBetween(first, last).map((m) => {
    const { day, month } = parseDayKey(m);
    return { key: m, label: `${day}.${month}.`, rate: weekRate(habit, m, values, isPaused, today) };
  });
}

/** Rates of the last `count` months, from the habit's first month on. */
export function monthlyRates(habit: Habit, values: Map<DayKey, number>, isPaused: PausePredicate, today: DayKey, count = 12): PeriodRate[] {
  const out: PeriodRate[] = [];
  const { year, month } = parseDayKey(today);
  for (let i = count - 1; i >= 0; i--) {
    const m0 = month - 1 - i;
    const y = year + Math.floor(m0 / 12);
    const m = ((m0 % 12) + 12) % 12;
    const from = makeDayKey(y, m + 1, 1);
    const to = makeDayKey(y, m + 1, daysInMonth(y, m + 1));
    if (to < habit.startDate) continue;
    out.push({ key: from, label: MONTHS[m], rate: completionRate(habit, values, isPaused, from, to, today) });
  }
  return out;
}

/** Sum of values per week (time: seconds) for the last `count` weeks. */
export function weeklySums(habit: Habit, values: Map<DayKey, number>, today: DayKey, count = 12): { monday: DayKey; value: number }[] {
  const last = weekStart(today);
  const first = [addDays(last, -7 * (count - 1)), weekStart(habit.startDate)].sort()[1];
  return mondaysBetween(first, last).map((monday) => {
    let value = 0;
    for (let i = 0; i < 7; i++) value += values.get(addDays(monday, i)) ?? 0;
    return { monday, value };
  });
}

/** Days with a value or a tick that were due (for "x Tage erfüllt" totals). */
export function countDoneDays(habit: Habit, values: Map<DayKey, number>): number {
  let n = 0;
  for (const [d, v] of values) if (v > 0 && isScheduled(habit, d)) n++;
  return n;
}
