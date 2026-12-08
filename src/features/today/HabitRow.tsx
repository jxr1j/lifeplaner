import { Check, Flame, Play, Plus, RotateCcw, Square } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { HabitIcon, ProgressBar } from '../../components/HabitIcon';
import type { ActiveTimer, DayKey, Habit } from '../../db/types';
import { dayTarget, formatValue, habitColor, isDayDone, isWeekly, weekProgressLabel, type WeekProgress } from '../../domain/habits';
import { sinceLabel, type QuitStats } from '../../domain/quit';
import type { Streak } from '../../domain/streaks';
import { timerState } from '../../domain/timer';
import { dayKey, weekStart } from '../../lib/days';
import { formatClock } from '../../lib/format';

export interface HabitRowProps {
  habit: Habit;
  date: DayKey;
  isToday: boolean;
  value: number;
  week?: WeekProgress;
  streak?: Streak;
  quit?: QuitStats;
  paused: boolean;
  timer?: ActiveTimer;
  now: number;
  onToggle: () => void;
  onNumber: () => void;
  onStart: () => void;
  onStop: () => void;
  onAddTime: () => void;
  onRelapse: () => void;
}

export function HabitRow(p: HabitRowProps) {
  const { habit, value, week } = p;
  const color = habitColor(habit);
  const running = p.timer?.habitId === habit.id ? p.timer : undefined;
  const runningSec = running ? timerState(running, p.now).elapsed : 0;
  // a running timer counts for the day it started on
  const runsToday = !!running && dayKey(running.startedAt) === p.date;
  const shownValue = value + (runsToday ? runningSec : 0);
  const doneToday = habit.kind !== 'quit' && isDayDone(habit, shownValue);
  // weekly goals: the row counts as done once the week is fulfilled
  const done = habit.kind !== 'quit' && (week ? week.done : doneToday);

  let subtitle: ReactNode;
  let ratio: number | undefined;
  if (habit.kind === 'quit') {
    const q = p.quit;
    subtitle = q ? `${sinceLabel(q.days)}${q.longest > q.days ? ` · Rekord ${q.longest} ${q.longest === 1 ? 'Tag' : 'Tage'}` : ''}` : '';
  } else if (week && isWeekly(habit.frequency)) {
    const live = habit.kind === 'time' && running && weekStart(dayKey(running.startedAt)) === week.monday ? { ...week, value: week.value + runningSec } : week;
    subtitle = weekProgressLabel(habit, live, p.isToday || p.date >= weekStart(dayKey()));
    ratio = live.target > 0 ? live.value / live.target : 0;
  } else if (habit.kind === 'number' || habit.kind === 'time') {
    const t = dayTarget(habit);
    // "6’500 von 10’000 Schritte": the unit only once
    subtitle = t !== undefined ? `${formatValue({ ...habit, unit: undefined }, shownValue)} von ${formatValue(habit, t)}` : formatValue(habit, shownValue);
    if (t) ratio = shownValue / t;
  }

  return (
    <div className={`flex items-center gap-1 rounded-2xl bg-zinc-900 py-1.5 pr-1.5 pl-1 ${p.paused ? 'opacity-60' : ''}`}>
      <Link to={`/habits/${habit.id}`} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-xl px-2 active:bg-zinc-800">
        <HabitIcon habit={habit} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className={`truncate text-base font-semibold ${done ? 'text-zinc-400' : 'text-zinc-100'}`}>{habit.name}</span>
            {p.streak && p.streak.current >= 2 && (
              <span className="flex shrink-0 items-center text-xs font-semibold text-amber-400" aria-label={`Serie ${p.streak.current}`}>
                <Flame size={13} />
                {p.streak.current}
              </span>
            )}
            {p.paused && <span className="shrink-0 rounded bg-zinc-800 px-1.5 text-xs text-zinc-400">pausiert</span>}
          </span>
          {subtitle && <span className="block truncate text-sm text-zinc-400">{subtitle}</span>}
          {ratio !== undefined && <ProgressBar ratio={ratio} color={color} className="mt-1.5" />}
        </span>
      </Link>
      <Action {...p} done={done} doneToday={doneToday} color={color} running={!!running} runningSec={runningSec} />
    </div>
  );
}

const actionBase = 'flex size-14 shrink-0 items-center justify-center rounded-2xl';

function Action(p: HabitRowProps & { done: boolean; doneToday: boolean; color: string; running: boolean; runningSec: number }) {
  const { habit, color } = p;
  if (habit.kind === 'check') {
    const on = p.doneToday;
    return (
      <button
        type="button"
        onClick={p.onToggle}
        aria-pressed={on}
        aria-label={on ? `${habit.name} erledigt` : `${habit.name} abhaken`}
        className={`${actionBase} active:scale-95`}
      >
        <span
          className="flex size-11 items-center justify-center rounded-full border-2 transition-colors"
          style={on ? { background: color, borderColor: color } : { borderColor: '#52525b' }}
        >
          {on && <Check size={26} strokeWidth={3} className="text-white" />}
        </span>
      </button>
    );
  }
  if (habit.kind === 'number') {
    return (
      <button
        type="button"
        onClick={p.onNumber}
        aria-label={`${habit.name} eintragen`}
        className={`${actionBase} border-2 active:bg-zinc-800`}
        style={{ borderColor: p.done ? color : '#3f3f46', background: p.done ? `${color}26` : undefined }}
      >
        {p.done ? <Check size={24} strokeWidth={3} style={{ color }} /> : <Plus size={24} className="text-zinc-300" />}
      </button>
    );
  }
  if (habit.kind === 'time') {
    if (p.running) {
      return (
        <button
          type="button"
          onClick={p.onStop}
          aria-label={`${habit.name} stoppen`}
          className={`${actionBase} flex-col gap-0.5 text-white`}
          style={{ background: color }}
        >
          <Square size={16} fill="currentColor" />
          <span className="text-[11px] font-semibold tabular-nums">{formatClock(p.runningSec)}</span>
        </button>
      );
    }
    if (!p.isToday) {
      return (
        <button type="button" onClick={p.onAddTime} aria-label={`Zeit für ${habit.name} nachtragen`} className={`${actionBase} bg-zinc-800 active:bg-zinc-700`}>
          <Plus size={24} />
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={p.onStart}
        aria-label={`${habit.name} starten`}
        className={`${actionBase} active:scale-95`}
        style={{ background: `${color}2e`, color }}
      >
        <Play size={24} fill="currentColor" />
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={p.onRelapse}
      aria-label={`Rückfall bei ${habit.name} erfassen`}
      className={`${actionBase} flex-col gap-0.5 bg-zinc-800 text-zinc-300 active:bg-zinc-700`}
    >
      <RotateCcw size={18} />
      <span className="text-[11px] font-semibold">Rückfall</span>
    </button>
  );
}
