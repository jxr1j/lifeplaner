import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { db } from '../db/db';
import type { ActiveTimer, DayKey, Entry, Habit, Pause, Relapse, TimeSession } from '../db/types';
import { buildValues, pausePredicate, type PausePredicate } from '../domain/habits';

export interface HabitData {
  habits: Habit[];
  entries: Entry[];
  sessions: TimeSession[];
  relapses: Relapse[];
  pauses: Pause[];
  timer: ActiveTimer | undefined;
}

/** Everything the habit views need; the amounts stay small (one value per habit and day). */
export function useHabitData(): HabitData | undefined {
  return useLiveQuery(async () => {
    const [habits, entries, sessions, relapses, pauses, timer] = await Promise.all([
      db.habits.toArray(),
      db.entries.toArray(),
      db.sessions.toArray(),
      db.relapses.toArray(),
      db.pauses.toArray(),
      db.timer.get('active'),
    ]);
    return { habits, entries, sessions, relapses, pauses, timer };
  }, []);
}

export interface HabitContext {
  values: Map<DayKey, number>;
  isPaused: PausePredicate;
  relapseDates: DayKey[];
}

/** Per habit: values per day, pause check and relapse days. */
export function useHabitContexts(data: HabitData | undefined): Map<string, HabitContext> {
  return useMemo(() => {
    const out = new Map<string, HabitContext>();
    if (!data) return out;
    for (const h of data.habits) {
      out.set(h.id, {
        values: buildValues(h, data.entries, data.sessions),
        isPaused: pausePredicate(h.id, data.pauses),
        relapseDates: data.relapses.filter((r) => r.habitId === h.id).map((r) => r.date),
      });
    }
    return out;
  }, [data]);
}
