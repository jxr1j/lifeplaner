import { describe, expect, it } from 'vitest';
import { pausePredicate } from './habits';
import { completionRate, computeStreak, weekRate } from './streaks';
import { habit, noPause, pause, ticks, values } from './testHelpers';

const TODAY = '2026-12-10'; // Thursday

describe('daily streaks', () => {
  const h = habit({ startDate: '2026-12-01' });

  it('counts consecutive days up to today', () => {
    const s = computeStreak(h, ticks('2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10'), noPause, TODAY);
    expect(s).toEqual({ current: 4, longest: 4, unit: 'days' });
  });

  it('an open today does not break the streak', () => {
    expect(computeStreak(h, ticks('2026-12-08', '2026-12-09'), noPause, TODAY).current).toBe(2);
  });

  it('a missed day breaks it, the longest stays', () => {
    const v = ticks('2026-12-01', '2026-12-02', '2026-12-03', '2026-12-05', '2026-12-09');
    expect(computeStreak(h, v, noPause, TODAY)).toEqual({ current: 1, longest: 3, unit: 'days' });
  });

  it('missed yesterday means no current streak', () => {
    expect(computeStreak(h, ticks('2026-12-07', '2026-12-08'), noPause, TODAY).current).toBe(0);
  });

  it('paused days neither count nor break the streak', () => {
    const isPaused = pausePredicate('h1', [pause('2026-12-05', '2026-12-07')]);
    const v = ticks('2026-12-03', '2026-12-04', '2026-12-08', '2026-12-09');
    expect(computeStreak(h, v, isPaused, TODAY)).toEqual({ current: 4, longest: 4, unit: 'days' });
  });

  it('a pause of another habit does not help', () => {
    const isPaused = pausePredicate('h1', [pause('2026-12-05', '2026-12-07', 'other')]);
    expect(computeStreak(h, ticks('2026-12-03', '2026-12-04', '2026-12-08', '2026-12-09'), isPaused, TODAY).current).toBe(2);
  });

  it('number habits need the daily target', () => {
    const steps = habit({ kind: 'number', target: 10000, startDate: '2026-12-07' });
    const v = values({ '2026-12-07': 11000, '2026-12-08': 10000, '2026-12-09': 9999 });
    expect(computeStreak(steps, v, noPause, TODAY)).toEqual({ current: 0, longest: 2, unit: 'days' });
  });

  it('does not count days before the start', () => {
    expect(computeStreak(habit({ startDate: '2026-12-09' }), ticks('2026-12-01', '2026-12-09'), noPause, TODAY).longest).toBe(1);
  });
});

describe('weekday streaks', () => {
  // Monday, Wednesday, Friday
  const h = habit({ frequency: { type: 'weekdays', days: [1, 3, 5] }, startDate: '2026-11-30' });

  it('only the chosen days count', () => {
    // Mo 30.11., Mi 2.12., Fr 4.12., Mo 7.12., Mi 9.12. — Thursday today is not due
    const v = ticks('2026-11-30', '2026-12-02', '2026-12-04', '2026-12-07', '2026-12-09');
    expect(computeStreak(h, v, noPause, TODAY)).toEqual({ current: 5, longest: 5, unit: 'days' });
  });

  it('a missed due day breaks it, other days do not matter', () => {
    const v = ticks('2026-11-30', '2026-12-01', '2026-12-04', '2026-12-07', '2026-12-09');
    expect(computeStreak(h, v, noPause, TODAY)).toEqual({ current: 3, longest: 3, unit: 'days' });
  });

  it('a paused due day is skipped', () => {
    const isPaused = pausePredicate('h1', [pause('2026-12-02', '2026-12-02')]);
    const v = ticks('2026-11-30', '2026-12-04', '2026-12-07', '2026-12-09');
    expect(computeStreak(h, v, isPaused, TODAY).current).toBe(4);
  });
});

describe('weekly streaks', () => {
  const H = 3600;
  const reading = habit({ kind: 'time', target: 2 * H, frequency: { type: 'weeklySum' }, startDate: '2026-11-16' });

  it('counts fulfilled weeks, the running week does not break it', () => {
    const v = values({
      '2026-11-17': 2 * H, // week of 16.11. done
      '2026-11-25': 2 * H, // week of 23.11. done
      '2026-12-01': H, // week of 30.11. not done
      '2026-12-08': 3 * H, // week of 7.12. done (current week)
    });
    expect(computeStreak(reading, v, noPause, TODAY)).toEqual({ current: 1, longest: 2, unit: 'weeks' });
  });

  it('a not yet fulfilled current week keeps the streak', () => {
    const v = values({ '2026-11-17': 2 * H, '2026-11-25': 2 * H, '2026-12-01': 2 * H, '2026-12-08': H });
    expect(computeStreak(reading, v, noPause, TODAY).current).toBe(3);
  });

  it('a fully paused week is skipped', () => {
    const isPaused = pausePredicate('h1', [pause('2026-11-23', '2026-11-29')]);
    const v = values({ '2026-11-17': 2 * H, '2026-12-01': 2 * H });
    expect(computeStreak(reading, v, isPaused, TODAY)).toEqual({ current: 2, longest: 2, unit: 'weeks' });
  });

  it('x times per week', () => {
    const gym = habit({ frequency: { type: 'timesPerWeek', times: 2 }, startDate: '2026-11-23' });
    const v = ticks('2026-11-23', '2026-11-26', '2026-11-30', '2026-12-03', '2026-12-08');
    expect(computeStreak(gym, v, noPause, TODAY)).toEqual({ current: 2, longest: 2, unit: 'weeks' });
  });
});

describe('completion rate', () => {
  it('daily: done days of due days, open today left out', () => {
    const h = habit({ startDate: '2026-12-07' });
    const r = completionRate(h, ticks('2026-12-07', '2026-12-09'), noPause, '2026-12-07', '2026-12-13', TODAY);
    expect(r).toEqual({ done: 2, total: 3, rate: 2 / 3 });
  });

  it('paused days do not count', () => {
    const h = habit({ startDate: '2026-12-07' });
    const isPaused = pausePredicate('h1', [pause('2026-12-08', '2026-12-08')]);
    expect(completionRate(h, ticks('2026-12-07', '2026-12-09'), isPaused, '2026-12-07', '2026-12-13', TODAY).rate).toBe(1);
  });

  it('weekly: fulfilled weeks whose Monday is in the period', () => {
    const gym = habit({ frequency: { type: 'timesPerWeek', times: 1 }, startDate: '2026-11-01' });
    // November: Mondays 2., 9., 16., 23., 30.
    const r = completionRate(gym, ticks('2026-11-03', '2026-11-18', '2026-12-01'), noPause, '2026-11-01', '2026-11-30', TODAY);
    expect(r).toEqual({ done: 3, total: 5, rate: 3 / 5 });
  });

  it('week rate of a weekly sum is the share of the target', () => {
    const H = 3600;
    const reading = habit({ kind: 'time', target: 2 * H, frequency: { type: 'weeklySum' } });
    expect(weekRate(reading, '2026-12-07', values({ '2026-12-08': H }), noPause, TODAY).rate).toBe(0.5);
  });
});
