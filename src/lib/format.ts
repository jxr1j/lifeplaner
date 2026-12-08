import type { DayKey } from '../db/types';
import { addDays, dayKey, dayStart, daysBetween } from './days';

const pad = (n: number) => String(n).padStart(2, '0');

/** Stopwatch style: 0:05, 12:34, 1:02:03 */
export function formatClock(sec: number): string {
  const total = Math.max(0, Math.floor(sec));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** Readable duration: "45 Min.", "2 h", "1 h 20", "0 Min." */
export function formatDuration(sec: number): string {
  const totalMin = Math.round(Math.max(0, sec) / 60);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m} Min.`;
  if (m === 0) return `${h} h`;
  return `${h} h ${pad(m)}`;
}

/** Long form for questions: "6 h 12 Min." */
export function formatDurationLong(sec: number): string {
  const totalMin = Math.round(Math.max(0, sec) / 60);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m} Min.`;
  return m === 0 ? `${h} h` : `${h} h ${m} Min.`;
}

const numberFormats = new Map<number, Intl.NumberFormat>();

/** Swiss grouping (10'000) with a decimal comma. */
export function formatNumber(n: number, decimals = 0): string {
  let f = numberFormats.get(decimals);
  if (!f) numberFormats.set(decimals, (f = new Intl.NumberFormat('de-CH', { maximumFractionDigits: decimals })));
  return f.format(n).replace(/['’]/g, '’').replace('.', ',');
}

export function formatDecimalInput(n: number | null | undefined): string {
  if (n === null || n === undefined) return '';
  return String(Math.round(n * 100) / 100).replace('.', ',');
}

/** Accepts "82,5" and "82.5" and "10'000"; null for empty, invalid or negative input. */
export function parseDecimal(text: string): number | null {
  const t = text.trim().replace(/['’\s]/g, '').replace(',', '.');
  if (!t || !/^\d*\.?\d*$/.test(t) || t === '.') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

const longDate = new Intl.DateTimeFormat('de-CH', { weekday: 'long', day: 'numeric', month: 'long' });
const longDateYear = new Intl.DateTimeFormat('de-CH', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
const shortDate = new Intl.DateTimeFormat('de-CH', { day: 'numeric', month: 'short' });
const shortDateYear = new Intl.DateTimeFormat('de-CH', { day: 'numeric', month: 'short', year: 'numeric' });
const dayMonth = new Intl.DateTimeFormat('de-CH', { day: 'numeric', month: 'long' });
const timeFormat = new Intl.DateTimeFormat('de-CH', { hour: '2-digit', minute: '2-digit' });

export const formatTime = (ts: number) => timeFormat.format(ts);
export const formatDayMonth = (key: DayKey) => dayMonth.format(dayStart(key));

/** "Montag, 8. Dezember" (this year) or "Mo., 8. Dezember 2025" */
export function formatLongDay(key: DayKey, today = dayKey()): string {
  return key.slice(0, 4) === today.slice(0, 4) ? longDate.format(dayStart(key)) : longDateYear.format(dayStart(key));
}

/** "8. Dez." or "8. Dez. 2025" for other years */
export function formatShortDay(key: DayKey, today = dayKey()): string {
  return key.slice(0, 4) === today.slice(0, 4) ? shortDate.format(dayStart(key)) : shortDateYear.format(dayStart(key));
}

/** "Heute", "Gestern", "Morgen" or the long date. */
export function relativeDayLabel(key: DayKey, today = dayKey()): string {
  if (key === today) return 'Heute';
  if (key === addDays(today, -1)) return 'Gestern';
  if (key === addDays(today, 1)) return 'Morgen';
  return formatLongDay(key, today);
}

/** "vor 3 Tagen", "heute", "gestern" */
export function agoLabel(ts: number, now = Date.now()): string {
  const d = daysBetween(dayKey(ts), dayKey(now));
  if (d <= 0) return 'heute';
  if (d === 1) return 'gestern';
  return `vor ${d} Tagen`;
}

export function plural(n: number, one: string, many: string): string {
  return `${formatNumber(n)} ${n === 1 ? one : many}`;
}
