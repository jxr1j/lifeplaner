import { db, newId, type LifeDB } from '../db/db';
import type { ActiveTimer, DayKey, SessionSource, TimeSession } from '../db/types';
import { dayKey, dayStart } from '../lib/days';
import { creditedSec, MIN_SESSION_SEC, timerState } from '../domain/timer';

export async function getActiveTimer(database: LifeDB = db): Promise<ActiveTimer | undefined> {
  return database.timer.get('active');
}

/**
 * Starts the stopwatch for a habit. Only one timer runs at a time: a running timer of another
 * habit is stopped first and its time is saved.
 */
export async function startTimer(habitId: string, database: LifeDB = db, now = Date.now(), countdown?: number): Promise<TimeSession | null> {
  return database.transaction('rw', database.timer, database.sessions, async () => {
    const running = await database.timer.get('active');
    let saved: TimeSession | null = null;
    if (running) {
      if (running.habitId === habitId) return null;
      saved = await stopTimer(database, now);
    }
    await database.timer.put({ id: 'active', habitId, startedAt: now, ...(countdown ? { countdown } : {}) });
    return saved;
  });
}

/** Sets or changes the countdown length of the running timer (counted from its start), undefined: back to stopwatch. */
export async function setCountdown(seconds: number | undefined, database: LifeDB = db): Promise<void> {
  await database.timer
    .where('id')
    .equals('active')
    .modify((t) => {
      if (seconds === undefined) delete t.countdown;
      else t.countdown = seconds;
    });
}

/**
 * Stops the running timer and saves a session. `durationSec` overrides the measured time
 * (corrected forgotten timer). Returns null when nothing was saved.
 */
export async function stopTimer(database: LifeDB = db, now = Date.now(), durationSec?: number): Promise<TimeSession | null> {
  return database.transaction('rw', database.timer, database.sessions, async () => {
    const t = await database.timer.get('active');
    if (!t) return null;
    await database.timer.delete('active');
    const duration = Math.round(durationSec ?? creditedSec(t, now));
    if (duration < MIN_SESSION_SEC) return null;
    const session: TimeSession = {
      id: newId(),
      habitId: t.habitId,
      date: dayKey(t.startedAt),
      start: t.startedAt,
      duration,
      source: t.countdown !== undefined ? 'countdown' : 'stopwatch',
    };
    await database.sessions.add(session);
    return session;
  });
}

export async function discardTimer(database: LifeDB = db): Promise<void> {
  await database.timer.delete('active');
}

/** A countdown that ended while the app was closed is credited when it opens again. */
export async function finishCountdownIfDue(database: LifeDB = db, now = Date.now()): Promise<TimeSession | null> {
  const t = await database.timer.get('active');
  if (!t || t.countdown === undefined || !timerState(t, now).finished) return null;
  return stopTimer(database, now);
}

export async function addManualSession(
  habitId: string,
  date: DayKey,
  durationSec: number,
  startTime?: string,
  database: LifeDB = db,
): Promise<TimeSession> {
  const session: TimeSession = {
    id: newId(),
    habitId,
    date,
    start: startOf(date, startTime),
    duration: Math.round(durationSec),
    source: 'manual',
    ...(startTime ? {} : { noTime: true }),
  };
  await database.sessions.add(session);
  return session;
}

export async function updateSession(
  id: string,
  patch: { date: DayKey; startTime?: string; duration: number; source?: SessionSource },
  database: LifeDB = db,
): Promise<void> {
  await database.sessions.where('id').equals(id).modify((s) => {
    s.date = patch.date;
    s.start = startOf(patch.date, patch.startTime);
    s.duration = Math.round(patch.duration);
    if (patch.startTime) delete s.noTime;
    else s.noTime = true;
  });
}

export async function deleteSession(id: string, database: LifeDB = db): Promise<void> {
  await database.sessions.delete(id);
}

/** Puts a deleted session back unchanged (undo). */
export async function restoreSession(session: TimeSession, database: LifeDB = db): Promise<void> {
  await database.sessions.put(session);
}

/** "HH:MM" on that day, or noon when no time is given. */
function startOf(date: DayKey, time?: string): number {
  const base = dayStart(date);
  const m = time?.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return base + 12 * 3600_000;
  return base + (Number(m[1]) * 60 + Number(m[2])) * 60_000;
}
