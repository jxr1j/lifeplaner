import { describe, expect, it } from 'vitest';
import type { Person } from '../db/types';
import { birthdaysIcs, birthdayUid, durationFromMinutes, escapeText, foldLine, habitReminderIcs, icsFileName } from './ics';

const NOW = new Date('2026-12-08T10:00:00Z').getTime();
const lisa: Person = { id: 'p-lisa', name: 'Lisa', day: 12, month: 3, year: 1996, gifts: [], createdAt: 0 };
const leap: Person = { id: 'p-leap', name: 'Leo', day: 29, month: 2, gifts: [], createdAt: 0 };
const opts = { alarmTime: '09:00', alarmOnDay: true, daysBefore: 7, now: NOW };

const unfold = (ics: string) => ics.replace(/\r\n /g, '');
const lines = (ics: string) => unfold(ics).split('\r\n');

describe('ics', () => {
  it('birthday: yearly all-day event with stable UID and two alarms', () => {
    const ics = birthdaysIcs([lisa], opts);
    const l = lines(ics);
    expect(l[0]).toBe('BEGIN:VCALENDAR');
    expect(l).toContain('VERSION:2.0');
    expect(l).toContain(`UID:${birthdayUid('p-lisa')}`);
    expect(l).toContain('DTSTART;VALUE=DATE:20260312');
    expect(l).toContain('DTEND;VALUE=DATE:20260313');
    expect(l).toContain('RRULE:FREQ=YEARLY');
    expect(l).toContain('SUMMARY:🎂 Lisa');
    expect(l).toContain('DESCRIPTION:Geburtstag von Lisa (Jahrgang 1996)');
    expect(l).toContain('DTSTAMP:20261208T100000Z');
    // on the day at 09:00 and 7 days before at 09:00
    expect(l).toContain('TRIGGER:PT9H');
    expect(l).toContain('TRIGGER:-P6DT15H');
    expect(l.filter((x) => x === 'BEGIN:VALARM')).toHaveLength(2);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(ics.split('\n').every((x, i, a) => i === a.length - 1 || x.endsWith('\r'))).toBe(true);
  });

  it('the same person always gets the same UID', () => {
    const a = lines(birthdaysIcs([lisa], opts)).find((x) => x.startsWith('UID:'));
    const b = lines(birthdaysIcs([lisa, leap], { ...opts, now: NOW + 86_400_000 * 40 })).find((x) => x.startsWith('UID:birthday-p-lisa'));
    expect(a).toBe(b);
  });

  it('29 February repeats on the last day of February', () => {
    const l = lines(birthdaysIcs([leap], opts));
    expect(l).toContain('RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1');
    expect(l).toContain('DTSTART;VALUE=DATE:20260228'); // 2026 is no leap year
    expect(l).toContain('DESCRIPTION:Geburtstag von Leo');
  });

  it('alarms follow the settings', () => {
    const l = lines(birthdaysIcs([lisa], { alarmTime: '07:30', alarmOnDay: false, daysBefore: 1, now: NOW }));
    expect(l.filter((x) => x.startsWith('TRIGGER:'))).toEqual(['TRIGGER:-PT16H30M']);
    expect(l).toContain('DESCRIPTION:Lisa hat morgen Geburtstag');
    expect(lines(birthdaysIcs([lisa], { ...opts, alarmOnDay: false, daysBefore: 0 })).some((x) => x.startsWith('TRIGGER'))).toBe(false);
  });

  it('durations', () => {
    expect(durationFromMinutes(0)).toBe('PT0M');
    expect(durationFromMinutes(540)).toBe('PT9H');
    expect(durationFromMinutes(9 * 60 - 7 * 1440)).toBe('-P6DT15H');
    expect(durationFromMinutes(-1440)).toBe('-P1D');
    expect(durationFromMinutes(570)).toBe('PT9H30M');
  });

  it('habit reminder: daily at the chosen local time', () => {
    const l = lines(habitReminderIcs('21:00', 'https://example.org/lifeplaner/', NOW));
    expect(l).toContain('UID:habit-reminder@lifeplaner');
    expect(l).toContain('DTSTART:20261208T210000');
    expect(l).toContain('RRULE:FREQ=DAILY');
    expect(l).toContain('TRIGGER:PT0M');
    expect(l).toContain('SUMMARY:✅ Gewohnheiten abhaken');
    expect(l).toContain('URL:https://example.org/lifeplaner/');
  });

  it('escapes text and folds long lines at 75 octets', () => {
    expect(escapeText('a, b; c\\d\ne')).toBe('a\\, b\\; c\\\\d\\ne');
    const long = `SUMMARY:${'ä'.repeat(60)}`;
    const folded = foldLine(long);
    for (const part of folded.split('\r\n')) expect(new TextEncoder().encode(part).length).toBeLessThanOrEqual(75);
    expect(folded.replace(/\r\n /g, '')).toBe(long);
    const ics = birthdaysIcs([{ ...lisa, name: 'Maximilian-Alexander von Habsburg-Lothringen-Österreich, genannt Maxi' }], opts);
    for (const line of ics.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  });

  it('file names', () => {
    expect(icsFileName('Lisa Müller')).toBe('geburtstag-lisa-mueller.ics');
    expect(icsFileName('José')).toBe('geburtstag-jose.ics');
  });
});
