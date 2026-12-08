import type { DayKey, Habit, Pause } from '../db/types';

export function habit(partial: Partial<Habit> = {}): Habit {
  return {
    id: 'h1',
    name: 'Test',
    emoji: '✅',
    color: 'indigo',
    kind: 'check',
    frequency: { type: 'daily' },
    dayPart: 'any',
    order: 0,
    startDate: '2026-11-01',
    createdAt: 0,
    ...partial,
  };
}

export function values(entries: Record<DayKey, number>): Map<DayKey, number> {
  return new Map(Object.entries(entries));
}

export function ticks(...days: DayKey[]): Map<DayKey, number> {
  return new Map(days.map((d) => [d, 1]));
}

export const noPause = () => false;

export function pause(from: DayKey, to: DayKey, habitId: string | null = null): Pause {
  return { id: `${from}-${to}`, habitId, from, to };
}
