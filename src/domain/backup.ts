import type { LifeDB } from '../db/db';
import { getSettings } from '../db/settings';
import { DEFAULT_SETTINGS, type ActiveTimer, type DayLog, type Entry, type Habit, type Pause, type Person, type Relapse, type Settings, type TimeSession } from '../db/types';
import { isDayKey } from '../lib/days';
import { KIND_LABELS } from './habits';

/** Bump when the stored shape changes; imports of older versions are migrated in `parseBackup`. */
export const SCHEMA_VERSION = 1;

export interface BackupData {
  habits: Habit[];
  entries: Entry[];
  sessions: TimeSession[];
  timer: ActiveTimer[];
  relapses: Relapse[];
  pauses: Pause[];
  days: DayLog[];
  people: Person[];
  settings: Omit<Settings, 'lastBackupAt'>;
}

export interface Backup {
  app: 'lifeplaner';
  schemaVersion: number;
  exportedAt: number;
  data: BackupData;
}

export async function createBackup(database: LifeDB, now = Date.now()): Promise<Backup> {
  const [habits, entries, sessions, timer, relapses, pauses, days, people, settings] = await Promise.all([
    database.habits.toArray(),
    database.entries.toArray(),
    database.sessions.toArray(),
    database.timer.toArray(),
    database.relapses.toArray(),
    database.pauses.toArray(),
    database.days.toArray(),
    database.people.toArray(),
    getSettings(database),
  ]);
  const { lastBackupAt: _ignored, ...rest } = settings;
  return { app: 'lifeplaner', schemaVersion: SCHEMA_VERSION, exportedAt: now, data: { habits, entries, sessions, timer, relapses, pauses, days, people, settings: rest } };
}

export class BackupError extends Error {}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

function list<T>(data: Record<string, unknown>, key: string, check: (v: Record<string, unknown>) => boolean, label: string): T[] {
  const arr = data[key] ?? [];
  if (!Array.isArray(arr)) throw new BackupError(`„${label}“ ist ungültig.`);
  arr.forEach((v, i) => {
    if (!isObj(v) || !check(v)) throw new BackupError(`Eintrag ${i + 1} in „${label}“ ist ungültig.`);
  });
  return arr as T[];
}

/** Validates a parsed JSON backup; throws BackupError with a German message. */
export function parseBackup(json: unknown): Backup {
  if (!isObj(json) || json.app !== 'lifeplaner') throw new BackupError('Das ist keine Lifeplaner-Sicherung.');
  const version = json.schemaVersion;
  if (!isNum(version) || version < 1) throw new BackupError('Die Version der Sicherung fehlt.');
  if (version > SCHEMA_VERSION) throw new BackupError('Die Sicherung stammt aus einer neueren App-Version. Bitte zuerst die App aktualisieren.');
  if (!isObj(json.data)) throw new BackupError('Die Sicherung enthält keine Daten.');
  const d = json.data;
  const kinds = Object.keys(KIND_LABELS);

  const habits = list<Habit>(d, 'habits', (h) => isStr(h.id) && typeof h.name === 'string' && kinds.includes(h.kind as string) && isObj(h.frequency) && isDayKey(h.startDate), 'Gewohnheiten');
  const entries = list<Entry>(d, 'entries', (e) => isStr(e.id) && isStr(e.habitId) && isDayKey(e.date) && isNum(e.value), 'Einträge');
  const sessions = list<TimeSession>(d, 'sessions', (s) => isStr(s.id) && isStr(s.habitId) && isDayKey(s.date) && isNum(s.start) && isNum(s.duration) && s.duration >= 0, 'Zeitsitzungen');
  const timer = list<ActiveTimer>(d, 'timer', (t) => t.id === 'active' && isStr(t.habitId) && isNum(t.startedAt), 'Timer');
  const relapses = list<Relapse>(d, 'relapses', (r) => isStr(r.id) && isStr(r.habitId) && isDayKey(r.date), 'Rückfälle');
  const pauses = list<Pause>(d, 'pauses', (p) => isStr(p.id) && (p.habitId === null || isStr(p.habitId)) && isDayKey(p.from) && isDayKey(p.to), 'Pausen');
  const days = list<DayLog>(d, 'days', (x) => isDayKey(x.date) && (x.mood === undefined || (isNum(x.mood) && x.mood >= 1 && x.mood <= 5)), 'Tage');
  const people = list<Person>(
    d,
    'people',
    (p) => isStr(p.id) && typeof p.name === 'string' && isNum(p.day) && isNum(p.month) && p.month >= 1 && p.month <= 12 && (p.gifts === undefined || Array.isArray(p.gifts)),
    'Geburtstage',
  ).map((p) => ({ ...p, gifts: p.gifts ?? [] }));

  const habitIds = new Set(habits.map((h) => h.id));
  const orphan = [...entries, ...sessions, ...relapses].find((x) => !habitIds.has(x.habitId));
  if (orphan) throw new BackupError('Die Sicherung enthält Einträge ohne zugehörige Gewohnheit.');

  const settings = { ...DEFAULT_SETTINGS, ...(isObj(d.settings) ? (d.settings as Partial<Settings>) : {}) };
  delete settings.lastBackupAt;
  return {
    app: 'lifeplaner',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: isNum(json.exportedAt) ? json.exportedAt : Date.now(),
    data: { habits, entries, sessions, timer: timer.filter((t) => habitIds.has(t.habitId)), relapses, pauses, days, people, settings },
  };
}

/** Replaces all data with the backup in one transaction. */
export async function restoreBackup(database: LifeDB, backup: Backup): Promise<void> {
  const d = backup.data;
  await database.transaction('rw', database.tables, async () => {
    await Promise.all(database.tables.map((t) => t.clear()));
    await database.habits.bulkPut(d.habits);
    await database.entries.bulkPut(d.entries);
    await database.sessions.bulkPut(d.sessions);
    await database.timer.bulkPut(d.timer);
    await database.relapses.bulkPut(d.relapses);
    await database.pauses.bulkPut(d.pauses);
    await database.days.bulkPut(d.days);
    await database.people.bulkPut(d.people);
    await database.kv.put({ key: 'settings', value: { ...d.settings, lastBackupAt: backup.exportedAt } });
  });
}

export function backupFileName(kind: 'json' | 'entries' | 'sessions', now = new Date()): string {
  const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  if (kind === 'json') return `lifeplaner-backup-${stamp}.json`;
  return `lifeplaner-${kind === 'entries' ? 'eintraege' : 'zeiten'}-${stamp}.csv`;
}

// ---------- CSV (semicolon separated, UTF-8 with BOM so Excel shows umlauts) ----------

function cell(v: string | number): string {
  const s = String(v);
  return /[";\r\n]/.test(s) || /^\s|\s$/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: (string | number)[][]): string {
  return '﻿' + rows.map((r) => r.map(cell).join(';')).join('\r\n') + '\r\n';
}

const num = (n: number, decimals = 2) => String(Math.round(n * 10 ** decimals) / 10 ** decimals);

/** One row per tick / value and per relapse. */
export function entriesCsv(habits: Habit[], entries: Entry[], relapses: Relapse[]): string {
  const byId = new Map(habits.map((h) => [h.id, h]));
  const rows: { date: string; row: (string | number)[] }[] = [];
  for (const e of entries) {
    const h = byId.get(e.habitId);
    if (!h) continue;
    rows.push({ date: e.date, row: [e.date, h.name, KIND_LABELS[h.kind], h.kind === 'check' ? 'erledigt' : num(e.value), h.kind === 'number' ? (h.unit ?? '') : ''] });
  }
  for (const r of relapses) {
    const h = byId.get(r.habitId);
    if (h) rows.push({ date: r.date, row: [r.date, h.name, KIND_LABELS[h.kind], 'Rückfall', ''] });
  }
  rows.sort((a, b) => a.date.localeCompare(b.date) || String(a.row[1]).localeCompare(String(b.row[1]), 'de'));
  return toCsv([['Datum', 'Gewohnheit', 'Typ', 'Wert', 'Einheit'], ...rows.map((r) => r.row)]);
}

const SOURCE_LABEL: Record<TimeSession['source'], string> = { stopwatch: 'Stoppuhr', countdown: 'Countdown', manual: 'Nachgetragen' };

export function sessionsCsv(habits: Habit[], sessions: TimeSession[]): string {
  const byId = new Map(habits.map((h) => [h.id, h]));
  const pad = (n: number) => String(n).padStart(2, '0');
  const rows = [...sessions]
    .filter((s) => byId.has(s.habitId))
    .sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start)
    .map((s) => {
      const t = new Date(s.start);
      return [s.date, s.noTime ? '' : `${pad(t.getHours())}:${pad(t.getMinutes())}`, num(s.duration / 60, 1), byId.get(s.habitId)?.name ?? '', SOURCE_LABEL[s.source]];
    });
  return toCsv([['Datum', 'Start', 'Dauer (Min.)', 'Gewohnheit', 'Art'], ...rows]);
}
