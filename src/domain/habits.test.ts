import { describe, expect, it } from 'vitest';
import type { Entry, TimeSession } from '../db/types';
import { buildValues, isVisibleOn, pausePredicate, weekProgress, weekProgressLabel } from './habits';
import { habit, noPause, pause, values } from './testHelpers';

const H = 3600;

describe('weekly sums', () => {
  const reading = habit({ kind: 'time', target: 2 * H, frequency: { type: 'weeklySum' } });

  it('adds the sessions of Monday to Sunday', () => {
    const v = values({
      '2026-12-06': 5 * H, // Sunday of the previous week
      '2026-12-07': 30 * 60, // Monday
      '2026-12-10': 50 * 60,
      '2026-12-13': 10 * 60, // Sunday
      '2026-12-14': H, // next Monday
    });
    const wp = weekProgress(reading, '2026-12-07', v, noPause);
    expect(wp.value).toBe(90 * 60);
    expect(wp.target).toBe(2 * H);
    expect(wp.done).toBe(false);
    expect(weekProgressLabel(reading, wp)).toBe('1 h 30 von 2 h diese Woche');
  });

  it('is done once the weekly target is reached', () => {
    const v = values({ '2026-12-08': H, '2026-12-12': H });
    expect(weekProgress(reading, '2026-12-07', v, noPause).done).toBe(true);
  });

  it('builds day values from time sessions', () => {
    const sessions: TimeSession[] = [
      { id: 'a', habitId: 'h1', date: '2026-12-08', start: 0, duration: 600, source: 'stopwatch' },
      { id: 'b', habitId: 'h1', date: '2026-12-08', start: 0, duration: 1200, source: 'manual' },
      { id: 'c', habitId: 'other', date: '2026-12-08', start: 0, duration: 999, source: 'manual' },
    ];
    expect(buildValues(reading, [], sessions).get('2026-12-08')).toBe(1800);
  });

  it('reduces the target for paused days', () => {
    const isPaused = pausePredicate('h1', [pause('2026-12-07', '2026-12-09')]); // Mon–Wed paused
    const wp = weekProgress(reading, '2026-12-07', values({ '2026-12-12': 70 * 60 }), isPaused);
    expect(wp.activeDays).toBe(4);
    expect(wp.target).toBe(Math.round((2 * H * 4) / 7 / 60) * 60); // 1 h 09
    expect(wp.done).toBe(true);
    expect(weekProgressLabel(reading, wp)).toBe('1 h 10 von 1 h 09 diese Woche (anteilig)');
  });

  it('skips a fully paused week', () => {
    const isPaused = pausePredicate('h1', [pause('2026-12-01', '2026-12-31')]);
    expect(weekProgress(reading, '2026-12-07', new Map(), isPaused).skipped).toBe(true);
  });

  it('counts only days from the start in the first week', () => {
    const late = habit({ ...reading, startDate: '2026-12-11' }); // Friday: 3 active days
    const wp = weekProgress(late, '2026-12-07', new Map(), noPause);
    expect(wp.activeDays).toBe(3);
    expect(wp.target).toBe(Math.round((2 * H * 3) / 7 / 60) * 60);
  });
});

describe('x times per week', () => {
  const gym = habit({ frequency: { type: 'timesPerWeek', times: 3 } });

  it('counts done days', () => {
    const wp = weekProgress(gym, '2026-12-07', values({ '2026-12-07': 1, '2026-12-09': 1 }), noPause);
    expect(wp.value).toBe(2);
    expect(wp.done).toBe(false);
    expect(weekProgressLabel(gym, wp)).toBe('2 von 3× diese Woche');
  });

  it('rounds the reduced target up', () => {
    const isPaused = pausePredicate('h1', [pause('2026-12-07', '2026-12-09')]);
    expect(weekProgress(gym, '2026-12-07', new Map(), isPaused).target).toBe(2); // 3 × 4/7 = 1.7
  });

  it('number habits count days with the daily target reached', () => {
    const steps = habit({ kind: 'number', target: 10000, unit: 'Schritte', frequency: { type: 'timesPerWeek', times: 2 } });
    const wp = weekProgress(steps, '2026-12-07', values({ '2026-12-07': 12000, '2026-12-08': 9000, '2026-12-09': 10000 }), noPause);
    expect(wp.value).toBe(2);
    expect(wp.done).toBe(true);
  });
});

describe('visibility and pauses', () => {
  it('weekday habits appear only on their days', () => {
    const h = habit({ frequency: { type: 'weekdays', days: [1, 3, 5] } });
    expect(isVisibleOn(h, '2026-12-07')).toBe(true); // Monday
    expect(isVisibleOn(h, '2026-12-08')).toBe(false);
  });

  it('hides archived habits and days before the start', () => {
    expect(isVisibleOn(habit({ archivedAt: 1 }), '2026-12-07')).toBe(false);
    expect(isVisibleOn(habit({ startDate: '2026-12-08' }), '2026-12-07')).toBe(false);
  });

  it('applies global pauses and the habit’s own pauses only', () => {
    const p = pausePredicate('h1', [pause('2026-12-01', '2026-12-02'), pause('2026-12-05', '2026-12-05', 'h1'), pause('2026-12-09', '2026-12-09', 'h2')]);
    expect(p('2026-12-02')).toBe(true);
    expect(p('2026-12-05')).toBe(true);
    expect(p('2026-12-09')).toBe(false);
  });

  it('ignores empty entries', () => {
    const entries: Entry[] = [{ id: 'h1|2026-12-07', habitId: 'h1', date: '2026-12-07', value: 0, updatedAt: 0 }];
    expect(buildValues(habit(), entries, []).size).toBe(0);
  });
});
