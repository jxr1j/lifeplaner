import type { DayKey, Person } from '../db/types';
import { addDays, dayKey, parseDayKey } from '../lib/days';
import { birthdayInYear } from './birthdays';

/**
 * .ics files for a one-time import into the phone's calendar (no subscription: the data is local).
 * RFC 5545: CRLF line ends, lines folded at 75 octets, text escaped.
 */

const encoder = new TextEncoder();

/** Folds a content line at 75 octets without splitting a UTF-8 character. */
export function foldLine(line: string): string {
  if (encoder.encode(line).length <= 75) return line;
  const parts: string[] = [];
  let current = '';
  let bytes = 0;
  let limit = 75;
  for (const ch of line) {
    const n = encoder.encode(ch).length;
    if (bytes + n > limit) {
      parts.push(current);
      current = '';
      bytes = 0;
      limit = 74; // continuation lines start with a space
    }
    current += ch;
    bytes += n;
  }
  parts.push(current);
  return parts.join('\r\n ');
}

export function escapeText(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

const pad = (n: number) => String(n).padStart(2, '0');
const icsDate = (d: DayKey) => d.replace(/-/g, '');

function utcStamp(ts: number): string {
  const d = new Date(ts);
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}

/** RFC 5545 duration from signed minutes: 540 → "PT9H", -9180 → "-P6DT9H" … */
export function durationFromMinutes(minutes: number): string {
  if (minutes === 0) return 'PT0M';
  const sign = minutes < 0 ? '-' : '';
  let rest = Math.abs(minutes);
  const d = Math.floor(rest / 1440);
  rest -= d * 1440;
  const h = Math.floor(rest / 60);
  const m = rest - h * 60;
  const time = h || m ? `T${h ? `${h}H` : ''}${m ? `${m}M` : ''}` : '';
  return `${sign}P${d ? `${d}D` : ''}${time}`;
}

function parseTime(time: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time);
  return m ? Number(m[1]) * 60 + Number(m[2]) : 9 * 60;
}

function calendar(events: string[][]): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lifeplaner//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', ...events.flat(), 'END:VCALENDAR'];
  return lines.map(foldLine).join('\r\n') + '\r\n';
}

function alarm(description: string, trigger: string): string[] {
  return ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapeText(description)}`, `TRIGGER:${trigger}`, 'END:VALARM'];
}

export interface BirthdayIcsOptions {
  /** "HH:MM" of the alarms */
  alarmTime: string;
  alarmOnDay: boolean;
  /** 0 = no early alarm */
  daysBefore: number;
  now?: number;
}

/** Stable per person, so a second import updates the event instead of duplicating it. */
export const birthdayUid = (personId: string) => `birthday-${personId}@lifeplaner`;

/**
 * Yearly all-day event. 29 February repeats on the last day of February, so it shows up on
 * 28 February in non-leap years. Alarms are relative to the start of the day (midnight).
 */
export function birthdayEvent(person: Person, opts: BirthdayIcsOptions): string[] {
  const now = opts.now ?? Date.now();
  const year = parseDayKey(dayKey(now)).year;
  const leapDay = person.month === 2 && person.day === 29;
  const start = birthdayInYear(person, year);
  const minutes = parseTime(opts.alarmTime);
  const lines = [
    'BEGIN:VEVENT',
    `UID:${birthdayUid(person.id)}`,
    `DTSTAMP:${utcStamp(now)}`,
    `DTSTART;VALUE=DATE:${icsDate(start)}`,
    `DTEND;VALUE=DATE:${icsDate(addDays(start, 1))}`,
    leapDay ? 'RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1' : 'RRULE:FREQ=YEARLY',
    `SUMMARY:${escapeText(`🎂 ${person.name}`)}`,
    `DESCRIPTION:${escapeText(`Geburtstag von ${person.name}${person.year ? ` (Jahrgang ${person.year})` : ''}`)}`,
    'TRANSP:TRANSPARENT',
  ];
  if (opts.alarmOnDay) lines.push(...alarm(`${person.name} hat heute Geburtstag`, durationFromMinutes(minutes)));
  if (opts.daysBefore > 0) {
    const when = opts.daysBefore === 1 ? 'morgen' : `in ${opts.daysBefore} Tagen`;
    lines.push(...alarm(`${person.name} hat ${when} Geburtstag`, durationFromMinutes(minutes - opts.daysBefore * 1440)));
  }
  lines.push('END:VEVENT');
  return lines;
}

export function birthdaysIcs(people: Person[], opts: BirthdayIcsOptions): string {
  return calendar([...people].sort((a, b) => a.name.localeCompare(b.name, 'de')).map((p) => birthdayEvent(p, opts)));
}

/** Daily "Gewohnheiten abhaken" at a local (floating) time with an alarm at the start. */
export function habitReminderIcs(time: string, appUrl: string, now = Date.now()): string {
  const minutes = parseTime(time);
  const start = `${icsDate(dayKey(now))}T${pad(Math.floor(minutes / 60))}${pad(minutes % 60)}00`;
  const event = [
    'BEGIN:VEVENT',
    'UID:habit-reminder@lifeplaner',
    `DTSTAMP:${utcStamp(now)}`,
    `DTSTART:${start}`,
    'DURATION:PT10M',
    'RRULE:FREQ=DAILY',
    `SUMMARY:${escapeText('✅ Gewohnheiten abhaken')}`,
    `DESCRIPTION:${escapeText(`Lifeplaner öffnen: ${appUrl}`)}`,
    `URL:${appUrl}`,
    'TRANSP:TRANSPARENT',
    ...alarm('Gewohnheiten abhaken', 'PT0M'),
    'END:VEVENT',
  ];
  return calendar([event]);
}

/** "geburtstag-lisa-mueller.ics" */
export function icsFileName(name: string): string {
  const slug = name
    .toLocaleLowerCase('de')
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `geburtstag-${slug || 'person'}.ics`;
}
