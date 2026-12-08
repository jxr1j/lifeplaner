import { describe, expect, it } from 'vitest';
import { quitStats, sinceLabel } from './quit';
import { habit } from './testHelpers';

const phone = habit({ kind: 'quit', startDate: '2026-11-01' });

describe('quit habits', () => {
  it('counts from the start without relapses', () => {
    expect(quitStats(phone, [], '2026-11-11')).toEqual({ since: '2026-11-01', days: 10, longest: 10, relapses: 0 });
  });

  it('counts from the last relapse', () => {
    const s = quitStats(phone, ['2026-11-21', '2026-11-11'], '2026-11-25');
    expect(s.since).toBe('2026-11-21');
    expect(s.days).toBe(4);
    expect(s.longest).toBe(10);
    expect(s.relapses).toBe(2);
  });

  it('a relapse today restarts at 0, yesterday reads 1 day', () => {
    expect(quitStats(phone, ['2026-11-25'], '2026-11-25').days).toBe(0);
    expect(quitStats(phone, ['2026-11-24'], '2026-11-25').days).toBe(1);
    expect(sinceLabel(0)).toBe('seit heute');
    expect(sinceLabel(1)).toBe('seit 1 Tag');
    expect(sinceLabel(12)).toBe('seit 12 Tagen');
  });

  it('the current run can be the longest', () => {
    expect(quitStats(phone, ['2026-11-03'], '2026-12-01').longest).toBe(28);
  });

  it('ignores future relapses and counts a day only once', () => {
    const s = quitStats(phone, ['2026-11-10', '2026-11-10', '2026-12-24'], '2026-11-20');
    expect(s.relapses).toBe(1);
    expect(s.days).toBe(10);
  });

  it('a relapse before the start moves the start back', () => {
    const s = quitStats(phone, ['2026-10-20'], '2026-11-01');
    expect(s.since).toBe('2026-10-20');
    expect(s.days).toBe(12);
  });

  it('counts across the year change', () => {
    expect(quitStats(habit({ kind: 'quit', startDate: '2026-12-30' }), [], '2027-01-02').days).toBe(3);
  });
});
