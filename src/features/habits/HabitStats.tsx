import type { Habit, Pause, Relapse } from '../../db/types';
import type { HabitContext } from '../../hooks/useHabitData';

/** Streaks, heatmap, rates and charts – filled in with the statistics module. */
export default function HabitStats(_props: { habit: Habit; ctx: HabitContext; relapses: Relapse[]; pauses: Pause[] }) {
  return null;
}
