import type { DayKey, Person } from '../db/types';
import { daysBetween, daysInMonth, isLeapYear, makeDayKey, parseDayKey } from '../lib/days';

/** The birthday in a given year: 29 February falls on 28 February in non-leap years. */
export function birthdayInYear(person: Pick<Person, 'month' | 'day'>, year: number): DayKey {
  if (person.month === 2 && person.day === 29 && !isLeapYear(year)) return makeDayKey(year, 2, 28);
  return makeDayKey(year, person.month, Math.min(person.day, daysInMonth(year, person.month)));
}

export interface NextBirthday {
  date: DayKey;
  daysUntil: number;
  /** age on that day, when the year of birth is known */
  age?: number;
}

/** Next birthday from today on (today counts as the next one). */
export function nextBirthday(person: Pick<Person, 'month' | 'day' | 'year'>, today: DayKey): NextBirthday {
  const { year } = parseDayKey(today);
  let date = birthdayInYear(person, year);
  if (date < today) date = birthdayInYear(person, year + 1);
  const occYear = Number(date.slice(0, 4));
  const age = person.year && person.year < occYear ? occYear - person.year : undefined;
  return { date, daysUntil: daysBetween(today, date), age };
}

/** Age today, when the year of birth is known. */
export function currentAge(person: Pick<Person, 'month' | 'day' | 'year'>, today: DayKey): number | undefined {
  if (!person.year) return undefined;
  const { year } = parseDayKey(today);
  const age = year - person.year - (birthdayInYear(person, year) > today ? 1 : 0);
  return age >= 0 ? age : undefined;
}

/** "heute", "morgen", "in 5 Tagen" */
export function whenLabel(daysUntil: number): string {
  if (daysUntil === 0) return 'heute';
  if (daysUntil === 1) return 'morgen';
  return `in ${daysUntil} Tagen`;
}

/** "Lisa wird morgen 30", "Lisa hat heute Geburtstag" */
export function upcomingText(name: string, nb: NextBirthday): string {
  const when = whenLabel(nb.daysUntil);
  return nb.age !== undefined ? `${name} wird ${when} ${nb.age}` : `${name} hat ${when} Geburtstag`;
}

export function sortByNextBirthday<T extends Pick<Person, 'month' | 'day' | 'year' | 'name'>>(people: T[], today: DayKey): (T & { next: NextBirthday })[] {
  return people
    .map((p) => ({ ...p, next: nextBirthday(p, today) }))
    .sort((a, b) => a.next.daysUntil - b.next.daysUntil || a.name.localeCompare(b.name, 'de'));
}

/**
 * Fills {name} and {alter}. Without a known age, "{alter}" disappears together with a following
 * dot, so "zum {alter}. Geburtstag" reads "zum Geburtstag".
 */
export function fillTemplate(template: string, name: string, age?: number): string {
  let text = template.replace(/\{name\}/gi, name);
  text = age !== undefined ? text.replace(/\{alter\}/gi, String(age)) : text.replace(/\s*\{alter\}\.?/gi, '');
  return text.replace(/ {2,}/g, ' ').trim();
}

/**
 * Digits for wa.me in international form: "+41 79 123 45 67", "0041 79…" and "079 123 45 67"
 * (with the default country code) all become "41791234567".
 */
export function normalizePhone(phone: string | undefined, countryCode: string): string {
  if (!phone) return '';
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';
  if (trimmed.startsWith('+')) return digits;
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.startsWith('0')) return `${countryCode.replace(/\D/g, '')}${digits.slice(1)}`;
  return digits;
}

export function whatsappUrl(phone: string, text: string): string {
  const q = `text=${encodeURIComponent(text)}`;
  return phone ? `https://wa.me/${phone}?${q}` : `https://wa.me/?${q}`;
}

/** "?&body=" works on iOS and Android alike. */
export function smsUrl(phone: string, text: string): string {
  return `sms:${phone ? `+${phone}` : ''}?&body=${encodeURIComponent(text)}`;
}

export const MONTH_NAMES = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

/** "12. März" */
export function birthdayLabel(person: Pick<Person, 'month' | 'day' | 'year'>): string {
  return `${person.day}. ${MONTH_NAMES[person.month - 1]}${person.year ? ` ${person.year}` : ''}`;
}

/** A day/month pair that exists in some year (29 February included). */
export function isValidBirthday(day: number, month: number, year?: number): boolean {
  if (!Number.isInteger(day) || !Number.isInteger(month) || month < 1 || month > 12 || day < 1) return false;
  if (year !== undefined && (!Number.isInteger(year) || year < 1900 || year > 2100)) return false;
  const max = month === 2 ? (year === undefined || isLeapYear(year) ? 29 : 28) : daysInMonth(2000, month);
  return day <= max;
}
