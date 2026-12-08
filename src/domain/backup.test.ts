import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { LifeDB } from '../db/db';
import { getSettings, updateSettings } from '../db/settings';
import { createHabit, setEntry, addRelapse, saveDay, savePause } from '../stores/habitStore';
import { createPerson, addGift } from '../stores/peopleStore';
import { addManualSession, startTimer } from '../stores/timerStore';
import { BackupError, createBackup, entriesCsv, parseBackup, restoreBackup, SCHEMA_VERSION, sessionsCsv } from './backup';
import { habit } from './testHelpers';

const dbs: LifeDB[] = [];
function open(name: string) {
  const d = new LifeDB(name);
  dbs.push(d);
  return d;
}
afterEach(async () => {
  for (const d of dbs.splice(0)) await d.delete();
});

async function fill(database: LifeDB) {
  const read = await createHabit({ name: 'Lesen', emoji: '📚', color: 'amber', kind: 'time', target: 7200, frequency: { type: 'weeklySum' }, dayPart: 'evening', startDate: '2026-11-01' }, database);
  const kreatin = await createHabit({ name: 'Kreatin', emoji: '💊', color: 'indigo', kind: 'check', frequency: { type: 'daily' }, dayPart: 'morning', startDate: '2026-11-01' }, database);
  const phone = await createHabit({ name: 'Kein Handy', emoji: '📵', color: 'violet', kind: 'quit', frequency: { type: 'daily' }, dayPart: 'any', startDate: '2026-11-01' }, database);
  await setEntry(kreatin, '2026-12-01', 1, database);
  await addManualSession(read, '2026-12-02', 1800, '20:15', database);
  await startTimer(read, database, 1_000);
  await addRelapse(phone, '2026-12-03', database);
  await savePause({ habitId: null, from: '2026-12-10', to: '2026-12-12', reason: 'Ferien' }, database);
  await saveDay('2026-12-01', { mood: 4, note: 'gut' }, database);
  const lisa = await createPerson({ name: 'Lisa', day: 9, month: 12, year: 1996, phone: '079 123 45 67' }, database);
  await addGift(lisa, 'Buch', database);
  await updateSettings({ congratsTemplate: 'Hallo {name}', lastBackupAt: 5 }, database);
}

describe('backup', () => {
  it('round trip: export, JSON, import into an empty database', async () => {
    const source = open('backup-source');
    await fill(source);
    const backup = await createBackup(source, 42);
    expect(backup.schemaVersion).toBe(SCHEMA_VERSION);
    expect(backup.data.settings).not.toHaveProperty('lastBackupAt');

    const target = open('backup-target');
    await createHabit({ name: 'wird ersetzt', emoji: 'x', color: 'red', kind: 'check', frequency: { type: 'daily' }, dayPart: 'any', startDate: '2026-01-01' }, target);
    await restoreBackup(target, parseBackup(JSON.parse(JSON.stringify(backup))));

    const again = await createBackup(target, 42);
    expect(again.data).toEqual(backup.data);
    expect((await target.habits.toArray()).map((h) => h.name).sort()).toEqual(['Kein Handy', 'Kreatin', 'Lesen']);
    expect((await getSettings(target)).lastBackupAt).toBe(42);
    expect((await target.timer.get('active'))?.startedAt).toBe(1_000);
  });

  it('rejects files that are no backup', () => {
    expect(() => parseBackup({ foo: 1 })).toThrow(BackupError);
    expect(() => parseBackup({ app: 'gymlog', schemaVersion: 1, data: {} })).toThrow('keine Lifeplaner-Sicherung');
    expect(() => parseBackup({ app: 'lifeplaner', schemaVersion: 99, data: {} })).toThrow('neueren App-Version');
    expect(() => parseBackup({ app: 'lifeplaner', data: {} })).toThrow('Version');
  });

  it('rejects broken records with a readable message', () => {
    const base = { app: 'lifeplaner', schemaVersion: 1, exportedAt: 1 };
    expect(() => parseBackup({ ...base, data: { habits: [{ id: 'a', name: 'x', kind: 'nope', frequency: {}, startDate: '2026-01-01' }] } })).toThrow('Eintrag 1 in „Gewohnheiten“');
    expect(() => parseBackup({ ...base, data: { habits: [], entries: [{ id: 'e', habitId: 'missing', date: '2026-01-01', value: 1 }] } })).toThrow('ohne zugehörige Gewohnheit');
    expect(() => parseBackup({ ...base, data: { days: [{ date: '2026-02-30', mood: 3 }] } })).toThrow('„Tage“');
  });

  it('fills defaults for missing parts', () => {
    const b = parseBackup({ app: 'lifeplaner', schemaVersion: 1, data: { people: [{ id: 'p', name: 'A', day: 1, month: 1 }] } });
    expect(b.data.people[0].gifts).toEqual([]);
    expect(b.data.habits).toEqual([]);
    expect(b.data.settings.countryCode).toBe('41');
  });
});

describe('csv', () => {
  const steps = habit({ id: 's', name: 'Schritte', kind: 'number', unit: 'Schritte' });
  const tick = habit({ id: 'k', name: 'Kreatin; täglich' });
  const quit = habit({ id: 'q', name: 'Kein Handy', kind: 'quit' });
  const read = habit({ id: 'r', name: 'Lesen', kind: 'time' });

  it('entries: semicolons, quoting, BOM, relapses', () => {
    const csv = entriesCsv(
      [steps, tick, quit],
      [
        { id: '1', habitId: 's', date: '2026-12-02', value: 10500, updatedAt: 0 },
        { id: '2', habitId: 'k', date: '2026-12-01', value: 1, updatedAt: 0 },
      ],
      [{ id: 'r', habitId: 'q', date: '2026-12-03', createdAt: 0 }],
    );
    expect(csv.startsWith('﻿Datum;Gewohnheit;Typ;Wert;Einheit\r\n')).toBe(true);
    const rows = csv.slice(1).trim().split('\r\n');
    expect(rows[1]).toBe('2026-12-01;"Kreatin; täglich";Abhaken;erledigt;');
    expect(rows[2]).toBe('2026-12-02;Schritte;Zahl;10500;Schritte');
    expect(rows[3]).toBe('2026-12-03;Kein Handy;Ablegen;Rückfall;');
  });

  it('sessions in minutes with start time', () => {
    const start = new Date(2026, 11, 2, 20, 15).getTime();
    const csv = sessionsCsv(
      [read],
      [
        { id: 'a', habitId: 'r', date: '2026-12-02', start, duration: 1830, source: 'stopwatch' },
        { id: 'b', habitId: 'r', date: '2026-12-01', start: 0, duration: 600, source: 'manual', noTime: true },
      ],
    );
    const rows = csv.slice(1).trim().split('\r\n');
    expect(rows[0]).toBe('Datum;Start;Dauer (Min.);Gewohnheit;Art');
    expect(rows[1]).toBe('2026-12-01;;10;Lesen;Nachgetragen');
    expect(rows[2]).toBe('2026-12-02;20:15;30.5;Lesen;Stoppuhr');
  });
});
