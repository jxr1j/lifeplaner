import { describe, expect, it } from 'vitest';
import { heatLevel, monthlyRates, weeklyRates, weeklySums, weeklyTarget } from './stats';
import { habit, noPause, ticks, values } from './testHelpers';

describe('stats helpers', () => {
  it('weekly reference values', () => {
    expect(weeklyTarget(habit({ kind: 'time', target: 7200, frequency: { type: 'weeklySum' } }))).toBe(7200);
    expect(weeklyTarget(habit({ kind: 'time', target: 1800, frequency: { type: 'daily' } }))).toBe(1800 * 7);
    expect(weeklyTarget(habit({ kind: 'time', target: 1800, frequency: { type: 'weekdays', days: [1, 3] } }))).toBe(3600);
    expect(weeklyTarget(habit({ kind: 'number', frequency: { type: 'daily' } }))).toBeUndefined();
  });

  it('heat levels by share of the target', () => {
    const steps = habit({ kind: 'number', target: 10000 });
    expect(heatLevel(steps, 0)).toBe(0);
    expect(heatLevel(steps, 2000)).toBe(1);
    expect(heatLevel(steps, 5000)).toBe(2);
    expect(heatLevel(steps, 8000)).toBe(3);
    expect(heatLevel(steps, 12000)).toBe(4);
    expect(heatLevel(habit(), 1)).toBe(4);
  });

  it('weekly rates start at the first week of the habit', () => {
    const h = habit({ startDate: '2026-11-30' });
    const r = weeklyRates(h, ticks('2026-11-30', '2026-12-01', '2026-12-07'), noPause, '2026-12-08');
    expect(r.map((p) => p.key)).toEqual(['2026-11-30', '2026-12-07']);
    expect(r[0].rate.rate).toBeCloseTo(2 / 7);
    expect(r[1].rate).toEqual({ done: 1, total: 1, rate: 1 }); // Tuesday still open
  });

  it('monthly rates across a year change', () => {
    const h = habit({ startDate: '2026-12-30' });
    const r = monthlyRates(h, ticks('2026-12-30', '2026-12-31', '2027-01-01'), noPause, '2027-01-02');
    expect(r.map((p) => p.label)).toEqual(['Dez', 'Jan']);
    expect(r[0].rate.rate).toBe(1);
    expect(r[1].rate.rate).toBe(1);
  });

  it('weekly sums', () => {
    const h = habit({ kind: 'time', startDate: '2026-11-30' });
    expect(weeklySums(h, values({ '2026-12-01': 600, '2026-12-06': 600, '2026-12-07': 60 }), '2026-12-08')).toEqual([
      { monday: '2026-11-30', value: 1200 },
      { monday: '2026-12-07', value: 60 },
    ]);
  });
});
