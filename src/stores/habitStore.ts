import { db, newId, type LifeDB } from '../db/db';
import type { DayKey, DayLog, Habit, Pause } from '../db/types';
import { dayKey } from '../lib/days';

export type HabitInput = Omit<Habit, 'id' | 'order' | 'createdAt' | 'archivedAt'>;

export async function createHabit(input: HabitInput, database: LifeDB = db): Promise<string> {
  const id = newId();
  await database.transaction('rw', database.habits, async () => {
    const last = await database.habits.orderBy('order').last();
    await database.habits.add({ ...input, id, order: (last?.order ?? -1) + 1, createdAt: Date.now() });
  });
  return id;
}

export async function updateHabit(id: string, patch: Partial<HabitInput>, database: LifeDB = db): Promise<void> {
  await database.habits.update(id, patch);
}

export async function setArchived(id: string, archived: boolean, database: LifeDB = db): Promise<void> {
  await database.transaction('rw', database.habits, database.timer, async () => {
    if (archived) {
      // a running timer of an archived habit would be unreachable
      const t = await database.timer.get('active');
      if (t?.habitId === id) await database.timer.delete('active');
      await database.habits.update(id, { archivedAt: Date.now() });
    } else {
      const last = await database.habits.orderBy('order').last();
      await database.habits.where('id').equals(id).modify((h) => {
        delete h.archivedAt;
        h.order = (last?.order ?? 0) + 1;
      });
    }
  });
}

/** Deletes a habit with all its data (only offered for archived habits). */
export async function deleteHabit(id: string, database: LifeDB = db): Promise<void> {
  await database.transaction('rw', [database.habits, database.entries, database.sessions, database.relapses, database.pauses, database.timer], async () => {
    await database.entries.where('habitId').equals(id).delete();
    await database.sessions.where('habitId').equals(id).delete();
    await database.relapses.where('habitId').equals(id).delete();
    await database.pauses.where('habitId').equals(id).delete();
    const t = await database.timer.get('active');
    if (t?.habitId === id) await database.timer.delete('active');
    await database.habits.delete(id);
  });
}

export async function reorderHabits(ids: string[], database: LifeDB = db): Promise<void> {
  await database.transaction('rw', database.habits, async () => {
    await Promise.all(ids.map((id, order) => database.habits.update(id, { order })));
  });
}

const entryId = (habitId: string, date: DayKey) => `${habitId}|${date}`;

/** Sets the day's value; 0 removes the entry. */
export async function setEntry(habitId: string, date: DayKey, value: number, database: LifeDB = db): Promise<void> {
  const id = entryId(habitId, date);
  if (value > 0) await database.entries.put({ id, habitId, date, value, updatedAt: Date.now() });
  else await database.entries.delete(id);
}

export async function toggleCheck(habitId: string, date: DayKey, database: LifeDB = db): Promise<boolean> {
  return database.transaction('rw', database.entries, async () => {
    const existing = await database.entries.get(entryId(habitId, date));
    const done = !(existing && existing.value > 0);
    await setEntry(habitId, date, done ? 1 : 0, database);
    return done;
  });
}

export async function addToEntry(habitId: string, date: DayKey, delta: number, database: LifeDB = db): Promise<number> {
  return database.transaction('rw', database.entries, async () => {
    const existing = await database.entries.get(entryId(habitId, date));
    const value = Math.max(0, Math.round(((existing?.value ?? 0) + delta) * 100) / 100);
    await setEntry(habitId, date, value, database);
    return value;
  });
}

export async function addRelapse(habitId: string, date: DayKey, database: LifeDB = db): Promise<string> {
  const id = newId();
  await database.relapses.add({ id, habitId, date, createdAt: Date.now() });
  return id;
}

export async function deleteRelapse(id: string, database: LifeDB = db): Promise<void> {
  await database.relapses.delete(id);
}

export async function updateRelapse(id: string, date: DayKey, database: LifeDB = db): Promise<void> {
  await database.relapses.update(id, { date });
}

export async function savePause(pause: Omit<Pause, 'id'> & { id?: string }, database: LifeDB = db): Promise<void> {
  const from = pause.from <= pause.to ? pause.from : pause.to;
  const to = pause.from <= pause.to ? pause.to : pause.from;
  await database.pauses.put({ ...pause, id: pause.id ?? newId(), from, to, reason: pause.reason?.trim() || undefined });
}

export async function deletePause(id: string, database: LifeDB = db): Promise<void> {
  await database.pauses.delete(id);
}

export async function saveDay(date: DayKey, patch: Partial<Omit<DayLog, 'date'>>, database: LifeDB = db): Promise<void> {
  await database.transaction('rw', database.days, async () => {
    const current = (await database.days.get(date)) ?? { date };
    const next: DayLog = { ...current, ...patch };
    if (!next.note?.trim()) delete next.note;
    if (!next.mood) delete next.mood;
    if (next.note === undefined && next.mood === undefined) await database.days.delete(date);
    else await database.days.put(next);
  });
}

export function todayKey(): DayKey {
  return dayKey();
}
