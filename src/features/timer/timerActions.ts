import { showToast } from '../../components/Toast';
import { db } from '../../db/db';
import type { TimeSession } from '../../db/types';
import { timerState } from '../../domain/timer';
import { formatDuration } from '../../lib/format';
import { deleteSession, getActiveTimer, startTimer, stopTimer } from '../../stores/timerStore';

/** Pending "Wirklich 6 h 12 Min.?" question, shown by <StopTimerDialog/>. */
export interface StopQuestion {
  habitId: string;
  elapsed: number;
}

let question: StopQuestion | null = null;
const listeners = new Set<(q: StopQuestion | null) => void>();

export function subscribeStopQuestion(l: (q: StopQuestion | null) => void): () => void {
  listeners.add(l);
  l(question);
  return () => void listeners.delete(l);
}

export function setStopQuestion(q: StopQuestion | null): void {
  question = q;
  listeners.forEach((l) => l(q));
}

async function habitName(id: string): Promise<string> {
  return (await db.habits.get(id))?.name ?? 'Timer';
}

export async function savedToast(session: TimeSession | null, prefix = ''): Promise<void> {
  if (!session) {
    showToast('Unter 10 Sekunden – nicht gespeichert');
    return;
  }
  const name = await habitName(session.habitId);
  showToast(`${prefix}${name}: ${formatDuration(session.duration)} gespeichert`, {
    label: 'Rückgängig',
    run: () => void deleteSession(session.id),
  });
}

/** Stops the timer; a stopwatch that ran over 4 h asks first. */
export async function requestStopTimer(): Promise<void> {
  const t = await getActiveTimer();
  if (!t) return;
  const state = timerState(t, Date.now());
  if (state.suspicious) {
    setStopQuestion({ habitId: t.habitId, elapsed: state.elapsed });
    return;
  }
  await savedToast(await stopTimer());
}

/** Starts the stopwatch (or a countdown); a running timer of another habit is saved first. */
export async function startHabitTimer(habitId: string, countdownSec?: number): Promise<void> {
  const now = Date.now(); // the moment of the tap
  const running = await getActiveTimer();
  if (running && running.habitId !== habitId && timerState(running, now).suspicious) {
    // a forgotten timer must be checked before its hours are saved
    await requestStopTimer();
    return;
  }
  const saved = await startTimer(habitId, db, now, countdownSec);
  if (saved) await savedToast(saved, 'Gestoppt – ');
}
