import type { ActiveTimer } from '../db/types';

/** Stopping a timer that ran longer than this asks whether the time is right. */
export const FORGOTTEN_AFTER_SEC = 4 * 3600;

/** Stopwatch runs shorter than this are dropped (accidental taps). */
export const MIN_SESSION_SEC = 10;

export const COUNTDOWN_PRESETS_MIN = [5, 10, 15, 20, 30, 45, 60, 90];

/** Seconds since the start, derived from the stored start time only. */
export function elapsedSec(timer: Pick<ActiveTimer, 'startedAt'>, now: number): number {
  return Math.max(0, Math.floor((now - timer.startedAt) / 1000));
}

export interface TimerState {
  elapsed: number;
  /** countdown only */
  remaining?: number;
  finished: boolean;
  /** stopwatch ran longer than FORGOTTEN_AFTER_SEC */
  suspicious: boolean;
}

export function timerState(timer: ActiveTimer, now: number): TimerState {
  const elapsed = elapsedSec(timer, now);
  if (timer.countdown !== undefined) {
    const remaining = Math.max(0, timer.countdown - elapsed);
    return { elapsed: Math.min(elapsed, timer.countdown), remaining, finished: remaining === 0, suspicious: false };
  }
  return { elapsed, finished: false, suspicious: elapsed > FORGOTTEN_AFTER_SEC };
}

/** Seconds credited when stopping now: a countdown never credits more than its length. */
export function creditedSec(timer: ActiveTimer, now: number): number {
  const elapsed = elapsedSec(timer, now);
  return timer.countdown !== undefined ? Math.min(elapsed, timer.countdown) : elapsed;
}
