import Dexie, { type EntityTable } from 'dexie';
import type { ActiveTimer, DayLog, Entry, Habit, KvEntry, Pause, Person, Relapse, TimeSession } from './types';

export class LifeDB extends Dexie {
  habits!: EntityTable<Habit, 'id'>;
  entries!: EntityTable<Entry, 'id'>;
  sessions!: EntityTable<TimeSession, 'id'>;
  timer!: EntityTable<ActiveTimer, 'id'>;
  relapses!: EntityTable<Relapse, 'id'>;
  pauses!: EntityTable<Pause, 'id'>;
  days!: EntityTable<DayLog, 'date'>;
  people!: EntityTable<Person, 'id'>;
  kv!: EntityTable<KvEntry, 'key'>;

  constructor(name = 'lifeplaner') {
    super(name);
    this.version(1).stores({
      habits: 'id, order',
      entries: 'id, habitId, date',
      sessions: 'id, habitId, date, start',
      timer: 'id',
      relapses: 'id, habitId, date',
      pauses: 'id, habitId, from',
      days: 'date',
      people: 'id, name',
      kv: 'key',
    });
  }
}

export const db = new LifeDB();

export function newId(): string {
  return crypto.randomUUID();
}
