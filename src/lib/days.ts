import type { DayKey, Weekday } from '../db/types';

const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar day of a timestamp, "YYYY-MM-DD". */
export function dayKey(ts: number | Date = Date.now()): DayKey {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function makeDayKey(year: number, month: number, day: number): DayKey {
  return `${year}-${pad(month)}-${pad(day)}`;
}

export function parseDayKey(key: DayKey): { year: number; month: number; day: number } {
  const [year, month, day] = key.split('-').map(Number);
  return { year, month, day };
}

export function isDayKey(v: unknown): v is DayKey {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const { year, month, day } = parseDayKey(v);
  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month);
}

/** Local midnight of a day. */
export function dayStart(key: DayKey): number {
  const { year, month, day } = parseDayKey(key);
  return new Date(year, month - 1, day).getTime();
}

export function addDays(key: DayKey, n: number): DayKey {
  const { year, month, day } = parseDayKey(key);
  const d = new Date(Date.UTC(year, month - 1, day + n));
  return makeDayKey(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

/** Whole days from a to b (DST-safe), negative if b is before a. */
export function daysBetween(a: DayKey, b: DayKey): number {
  const pa = parseDayKey(a);
  const pb = parseDayKey(b);
  return Math.round((Date.UTC(pb.year, pb.month - 1, pb.day) - Date.UTC(pa.year, pa.month - 1, pa.day)) / 86_400_000);
}

/** 1 = Monday … 7 = Sunday */
export function weekday(key: DayKey): Weekday {
  const { year, month, day } = parseDayKey(key);
  const js = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return (js === 0 ? 7 : js) as Weekday;
}

/** Monday of the week the day is in (weeks start on Monday). */
export function weekStart(key: DayKey): DayKey {
  return addDays(key, 1 - weekday(key));
}

/** The 7 days Monday … Sunday of the week starting at `monday`. */
export function weekDays(monday: DayKey): DayKey[] {
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/** All days from a to b, both included (empty if b < a). */
export function dayRange(from: DayKey, to: DayKey): DayKey[] {
  const n = daysBetween(from, to);
  return n < 0 ? [] : Array.from({ length: n + 1 }, (_, i) => addDays(from, i));
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function monthKey(key: DayKey): string {
  return key.slice(0, 7);
}

/** Earlier / later of two day keys (string order is date order). */
export const minDay = (a: DayKey, b: DayKey) => (a < b ? a : b);
export const maxDay = (a: DayKey, b: DayKey) => (a > b ? a : b);
