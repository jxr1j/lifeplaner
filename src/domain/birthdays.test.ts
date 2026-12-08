import { describe, expect, it } from 'vitest';
import {
  birthdayInYear,
  currentAge,
  fillTemplate,
  isValidBirthday,
  nextBirthday,
  normalizePhone,
  smsUrl,
  sortByNextBirthday,
  upcomingText,
  whatsappUrl,
} from './birthdays';

const lisa = { name: 'Lisa', day: 9, month: 12, year: 1996 };

describe('next birthday and age', () => {
  it('today, tomorrow and later this year', () => {
    expect(nextBirthday(lisa, '2026-12-09')).toEqual({ date: '2026-12-09', daysUntil: 0, age: 30 });
    expect(nextBirthday(lisa, '2026-12-08')).toEqual({ date: '2026-12-09', daysUntil: 1, age: 30 });
    expect(upcomingText('Lisa', nextBirthday(lisa, '2026-12-08'))).toBe('Lisa wird morgen 30');
    expect(upcomingText('Lisa', nextBirthday(lisa, '2026-12-04'))).toBe('Lisa wird in 5 Tagen 30');
  });

  it('a birthday that has passed moves to next year (year change)', () => {
    expect(nextBirthday(lisa, '2026-12-10')).toEqual({ date: '2027-12-09', daysUntil: 364, age: 31 });
    const jan = { day: 2, month: 1, year: 2000 };
    expect(nextBirthday(jan, '2026-12-30')).toEqual({ date: '2027-01-02', daysUntil: 3, age: 27 });
    expect(currentAge(jan, '2026-12-30')).toBe(26);
    expect(currentAge(jan, '2027-01-02')).toBe(27);
  });

  it('without a year there is no age', () => {
    const p = { day: 9, month: 12 };
    expect(nextBirthday(p, '2026-12-08').age).toBeUndefined();
    expect(upcomingText('Tom', nextBirthday(p, '2026-12-09'))).toBe('Tom hat heute Geburtstag');
    expect(currentAge(p, '2026-12-08')).toBeUndefined();
  });

  it('29 February: on 28 February in non-leap years', () => {
    const leap = { day: 29, month: 2, year: 2000 };
    expect(birthdayInYear(leap, 2027)).toBe('2027-02-28');
    expect(birthdayInYear(leap, 2028)).toBe('2028-02-29');
    expect(nextBirthday(leap, '2027-02-01')).toEqual({ date: '2027-02-28', daysUntil: 27, age: 27 });
    expect(nextBirthday(leap, '2027-02-28').daysUntil).toBe(0);
    expect(nextBirthday(leap, '2027-03-01').date).toBe('2028-02-29');
    expect(nextBirthday(leap, '2028-02-28')).toEqual({ date: '2028-02-29', daysUntil: 1, age: 28 });
    expect(currentAge(leap, '2027-02-27')).toBe(26);
    expect(currentAge(leap, '2027-02-28')).toBe(27);
  });

  it('sorts by the next birthday, today first', () => {
    const people = [
      { name: 'B', day: 1, month: 1 },
      { name: 'A', day: 8, month: 12 },
      { name: 'C', day: 7, month: 12 },
    ];
    expect(sortByNextBirthday(people, '2026-12-08').map((p) => p.name)).toEqual(['A', 'B', 'C']);
  });

  it('validates day and month', () => {
    expect(isValidBirthday(29, 2)).toBe(true);
    expect(isValidBirthday(29, 2, 2001)).toBe(false);
    expect(isValidBirthday(29, 2, 2000)).toBe(true);
    expect(isValidBirthday(31, 4)).toBe(false);
    expect(isValidBirthday(31, 12, 1850)).toBe(false);
  });
});

describe('congratulations', () => {
  it('fills the placeholders', () => {
    expect(fillTemplate('Alles Gute zum {alter}. Geburtstag, {name}! 🎉', 'Lisa', 30)).toBe('Alles Gute zum 30. Geburtstag, Lisa! 🎉');
  });

  it('drops {alter} cleanly without a year', () => {
    expect(fillTemplate('Alles Gute zum {alter}. Geburtstag, {name}!', 'Tom')).toBe('Alles Gute zum Geburtstag, Tom!');
  });

  it('normalizes phone numbers for wa.me', () => {
    expect(normalizePhone('079 123 45 67', '41')).toBe('41791234567');
    expect(normalizePhone('+41 79 123 45 67', '41')).toBe('41791234567');
    expect(normalizePhone('0041 79 123 45 67', '41')).toBe('41791234567');
    expect(normalizePhone('+49 151 2345678', '41')).toBe('491512345678');
    expect(normalizePhone('0151 2345678', '49')).toBe('491512345678');
    expect(normalizePhone('', '41')).toBe('');
  });

  it('builds WhatsApp and SMS links', () => {
    expect(whatsappUrl('41791234567', 'Alles Gute!')).toBe('https://wa.me/41791234567?text=Alles%20Gute!');
    expect(whatsappUrl('', 'Hi')).toBe('https://wa.me/?text=Hi');
    expect(smsUrl('41791234567', 'Hi & so')).toBe('sms:+41791234567?&body=Hi%20%26%20so');
  });
});
