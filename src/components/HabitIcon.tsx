import type { Habit } from '../db/types';
import { habitColor } from '../domain/habits';

export function HabitIcon({ habit, size = 44 }: { habit: Pick<Habit, 'emoji' | 'color'>; size?: number }) {
  const color = habitColor(habit);
  return (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center rounded-full"
      style={{ width: size, height: size, background: `${color}26`, boxShadow: `inset 0 0 0 1.5px ${color}66`, fontSize: size * 0.5 }}
    >
      {habit.emoji || '•'}
    </span>
  );
}

export function ProgressBar({ ratio, color, className = '' }: { ratio: number; color: string; className?: string }) {
  return (
    <div className={`h-1.5 overflow-hidden rounded-full bg-zinc-800 ${className}`}>
      <div className="h-full rounded-full transition-[width]" style={{ width: `${Math.min(1, Math.max(0, ratio)) * 100}%`, background: color }} />
    </div>
  );
}
