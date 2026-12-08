import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { LifeDB } from '../db/db';
import { timerState } from '../domain/timer';
import { dayKey } from '../lib/days';
import { finishCountdownIfDue, getActiveTimer, setCountdown, startTimer, stopTimer } from './timerStore';

const MIN = 60_000;
let names: string[] = [];

function openDb(name: string): LifeDB {
  names.push(name);
  return new LifeDB(name);
}

afterEach(async () => {
  for (const n of names) await new LifeDB(n).delete();
  names = [];
});

describe('timer survives a restart', () => {
  it('derives the duration from the stored start after reopening the database', async () => {
    const t0 = new Date(2026, 11, 8, 20, 0).getTime();
    const first = openDb('timer-restart');
    await startTimer('reading', first, t0);
    first.close(); // app closed, phone locked, restarted …

    const second = new LifeDB('timer-restart');
    const running = await getActiveTimer(second);
    expect(running?.startedAt).toBe(t0);
    expect(timerState(running!, t0 + 47 * MIN).elapsed).toBe(47 * 60);

    const session = await stopTimer(second, t0 + 47 * MIN);
    expect(session).toMatchObject({ habitId: 'reading', duration: 47 * 60, date: dayKey(t0), source: 'stopwatch' });
    expect(await getActiveTimer(second)).toBeUndefined();
    second.close();
  });

  it('only one timer runs: starting another saves the first', async () => {
    const database = openDb('timer-single');
    const t0 = new Date(2026, 11, 8, 9, 0).getTime();
    await startTimer('a', database, t0);
    const saved = await startTimer('b', database, t0 + 10 * MIN);
    expect(saved).toMatchObject({ habitId: 'a', duration: 600 });
    expect((await getActiveTimer(database))?.habitId).toBe('b');
    expect(await database.sessions.count()).toBe(1);
  });

  it('starting the running habit again changes nothing', async () => {
    const database = openDb('timer-same');
    await startTimer('a', database, 1000);
    await startTimer('a', database, 5000);
    expect((await getActiveTimer(database))?.startedAt).toBe(1000);
  });

  it('drops accidental runs under 10 seconds', async () => {
    const database = openDb('timer-short');
    await startTimer('a', database, 0);
    expect(await stopTimer(database, 5000)).toBeNull();
    expect(await database.sessions.count()).toBe(0);
  });

  it('a corrected duration replaces the measured one', async () => {
    const database = openDb('timer-forgotten');
    await startTimer('a', database, 0);
    const s = await stopTimer(database, 6 * 3600_000 + 12 * MIN, 45 * 60);
    expect(s?.duration).toBe(45 * 60);
  });

  it('a session after midnight counts for the start day', async () => {
    const database = openDb('timer-midnight');
    const t0 = new Date(2026, 11, 8, 23, 30).getTime();
    await startTimer('a', database, t0);
    expect((await stopTimer(database, t0 + 60 * MIN))?.date).toBe('2026-12-08');
  });
});

describe('countdown', () => {
  it('ended while the app was closed: credited once with its length', async () => {
    const t0 = new Date(2026, 11, 8, 18, 0).getTime();
    const first = openDb('countdown-closed');
    await startTimer('a', first, t0, 30 * 60);
    first.close();

    const second = new LifeDB('countdown-closed');
    expect(await finishCountdownIfDue(second, t0 + 20 * MIN)).toBeNull();
    const s = await finishCountdownIfDue(second, t0 + 3 * 60 * MIN);
    expect(s).toMatchObject({ duration: 30 * 60, source: 'countdown' });
    expect(await finishCountdownIfDue(second, t0 + 3 * 60 * MIN)).toBeNull();
    second.close();
  });

  it('stopped early credits the time so far', async () => {
    const database = openDb('countdown-early');
    await startTimer('a', database, 0, 30 * 60);
    expect((await stopTimer(database, 12 * MIN))?.duration).toBe(12 * 60);
  });

  it('a countdown can be set on a running stopwatch, counted from its start', async () => {
    const database = openDb('countdown-set');
    await startTimer('a', database, 0);
    await setCountdown(15 * 60, database);
    const t = await getActiveTimer(database);
    expect(timerState(t!, 5 * MIN)).toMatchObject({ remaining: 10 * 60, finished: false });
    expect(timerState(t!, 16 * MIN)).toMatchObject({ remaining: 0, finished: true, elapsed: 15 * 60 });
  });

  it('a long stopwatch is flagged as possibly forgotten', () => {
    expect(timerState({ id: 'active', habitId: 'a', startedAt: 0 }, 4 * 3600_000 + 1000).suspicious).toBe(true);
    expect(timerState({ id: 'active', habitId: 'a', startedAt: 0 }, 3 * 3600_000).suspicious).toBe(false);
  });
});
