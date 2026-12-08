import type { DayKey, Habit } from '../db/types';
import { daysBetween, minDay } from '../lib/days';

export interface QuitStats {
  /** day the current clean run started (last relapse or start) */
  since: DayKey;
  /** days since then ("seit X Tagen") */
  days: number;
  /** longest run in days, the current one included */
  longest: number;
  relapses: number;
}

/**
 * "Ablegen" habits: days are counted from the start or the last relapse. Runs are the days
 * between two events (start, relapses, today), so a relapse yesterday reads "seit 1 Tag".
 */
export function quitStats(habit: Habit, relapseDates: DayKey[], today: DayKey): QuitStats {
  const dates = [...new Set(relapseDates.filter((d) => d <= today))].sort();
  const start = dates.length > 0 ? minDay(habit.startDate, dates[0]) : habit.startDate;
  // start, then every relapse (a relapse on the start day just restarts at 0)
  const points = [start, ...dates];
  let longest = 0;
  let prev = points[0];
  for (const d of points.slice(1)) {
    longest = Math.max(longest, daysBetween(prev, d));
    prev = d;
  }
  const since = prev;
  const days = Math.max(0, daysBetween(since, today));
  longest = Math.max(longest, days);
  return { since, days, longest, relapses: dates.length };
}

export function sinceLabel(days: number): string {
  if (days === 0) return 'seit heute';
  return days === 1 ? 'seit 1 Tag' : `seit ${days} Tagen`;
}
