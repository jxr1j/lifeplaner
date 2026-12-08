import type { DayKey, Habit } from '../db/types';
import { addDays, daysInMonth, dayRange, maxDay, minDay, parseDayKey, weekStart } from '../lib/days';
import { isDayDone, isScheduled, isWeekly, mondaysBetween, weekProgress, type PausePredicate } from './habits';

export interface Streak {
  current: number;
  longest: number;
  unit: 'days' | 'weeks';
}

/**
 * Daily habits count days, weekday habits count only their days, weekly goals count fulfilled weeks.
 * Paused days (and fully paused weeks) neither count nor break a streak. Today (this week) still open
 * does not break it either.
 */
export function computeStreak(habit: Habit, values: Map<DayKey, number>, isPaused: PausePredicate, today: DayKey): Streak {
  if (habit.startDate > today) return { current: 0, longest: 0, unit: isWeekly(habit.frequency) ? 'weeks' : 'days' };
  let run = 0;
  let longest = 0;

  if (isWeekly(habit.frequency)) {
    const thisWeek = weekStart(today);
    for (const monday of mondaysBetween(weekStart(habit.startDate), thisWeek)) {
      const wp = weekProgress(habit, monday, values, isPaused);
      if (wp.skipped) continue;
      if (wp.done) {
        run++;
        longest = Math.max(longest, run);
      } else if (monday !== thisWeek) {
        run = 0;
      }
    }
    return { current: run, longest, unit: 'weeks' };
  }

  for (const d of dayRange(habit.startDate, today)) {
    if (!isScheduled(habit, d) || isPaused(d)) continue;
    if (isDayDone(habit, values.get(d) ?? 0)) {
      run++;
      longest = Math.max(longest, run);
    } else if (d !== today) {
      run = 0;
    }
  }
  return { current: run, longest, unit: 'days' };
}

export interface Rate {
  done: number;
  total: number;
  /** 0–1, null when nothing counted in the period */
  rate: number | null;
}

const rate = (done: number, total: number): Rate => ({ done, total, rate: total > 0 ? done / total : null });

/**
 * Share of fulfilled days (daily/weekday habits) or weeks (weekly goals) in [from, to].
 * Paused days and fully paused weeks are left out; today (this week) only counts once fulfilled.
 * Weeks belong to the period their Monday is in.
 */
export function completionRate(
  habit: Habit,
  values: Map<DayKey, number>,
  isPaused: PausePredicate,
  from: DayKey,
  to: DayKey,
  today: DayKey,
): Rate {
  if (isWeekly(habit.frequency)) {
    const thisWeek = weekStart(today);
    let done = 0;
    let total = 0;
    for (const monday of mondaysBetween(weekStart(maxDay(from, habit.startDate)), weekStart(minDay(to, today)))) {
      if (monday < from || monday > to) continue;
      const wp = weekProgress(habit, monday, values, isPaused);
      if (wp.skipped) continue;
      if (wp.done) done++;
      else if (monday === thisWeek) continue;
      total++;
    }
    return rate(done, total);
  }
  let done = 0;
  let total = 0;
  for (const d of dayRange(maxDay(from, habit.startDate), minDay(to, today))) {
    if (!isScheduled(habit, d) || isPaused(d)) continue;
    const ok = isDayDone(habit, values.get(d) ?? 0);
    if (ok) done++;
    else if (d === today) continue;
    total++;
  }
  return rate(done, total);
}

/** Progress of a single week as 0–1 (weekly goals: value / target, daily habits: share of due days). */
export function weekRate(habit: Habit, monday: DayKey, values: Map<DayKey, number>, isPaused: PausePredicate, today: DayKey): Rate {
  if (isWeekly(habit.frequency)) {
    const wp = weekProgress(habit, monday, values, isPaused);
    if (wp.skipped || monday < weekStart(habit.startDate) || monday > today) return rate(0, 0);
    return { done: wp.value, total: wp.target, rate: Math.min(1, wp.target > 0 ? wp.value / wp.target : 0) };
  }
  return completionRate(habit, values, isPaused, monday, addDays(monday, 6), today);
}

/** First and last day of the month a day is in. */
export function monthBounds(key: DayKey): { from: DayKey; to: DayKey } {
  const { year, month } = parseDayKey(key);
  const from = `${key.slice(0, 7)}-01`;
  return { from, to: `${key.slice(0, 7)}-${String(daysInMonth(year, month)).padStart(2, '0')}` };
}
