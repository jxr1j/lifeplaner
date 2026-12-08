import { describe, expect, it } from 'vitest';
import { addDays, dayRange, daysBetween, isDayKey, weekday, weekDays, weekStart } from './days';

describe('days', () => {
  it('weeks start on Monday', () => {
    // 2026-12-07 is a Monday
    expect(weekday('2026-12-07')).toBe(1);
    expect(weekday('2026-12-13')).toBe(7);
    expect(weekStart('2026-12-07')).toBe('2026-12-07');
    expect(weekStart('2026-12-13')).toBe('2026-12-07');
    expect(weekStart('2026-12-14')).toBe('2026-12-14');
  });

  it('weeks across a year change', () => {
    // 2027-01-01 is a Friday, its week starts on Monday 2026-12-28
    expect(weekStart('2027-01-01')).toBe('2026-12-28');
    expect(weekStart('2027-01-03')).toBe('2026-12-28');
    expect(weekDays('2026-12-28')).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
  });

  it('adds days across months, leap days and DST', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1);
    expect(dayRange('2026-12-30', '2027-01-02')).toHaveLength(4);
    expect(dayRange('2026-12-30', '2026-12-29')).toEqual([]);
  });

  it('validates day keys', () => {
    expect(isDayKey('2028-02-29')).toBe(true);
    expect(isDayKey('2027-02-29')).toBe(false);
    expect(isDayKey('2027-13-01')).toBe(false);
    expect(isDayKey('heute')).toBe(false);
  });
});
