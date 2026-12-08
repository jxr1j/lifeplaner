import { Archive, ChevronRight, Flame, ListPlus, Plus } from 'lucide-react';
import { lazy, Suspense, useMemo } from 'react';
import { Link, useNavigate } from 'react-router';
import { PrimaryButton } from '../../components/fields';
import { HabitIcon } from '../../components/HabitIcon';
import { EmptyState, IconButton, Page } from '../../components/Page';
import { SortableList } from '../../components/SortableList';
import type { Habit } from '../../db/types';
import { byOrder, frequencyLabel, KIND_LABELS } from '../../domain/habits';
import { quitStats, sinceLabel } from '../../domain/quit';
import { computeStreak } from '../../domain/streaks';
import { useHabitContexts, useHabitData, type HabitContext } from '../../hooks/useHabitData';
import { dayKey } from '../../lib/days';
import { reorderHabits } from '../../stores/habitStore';

const MoodCard = lazy(() => import('./MoodCard'));

export function HabitsPage() {
  const data = useHabitData();
  const contexts = useHabitContexts(data);
  const navigate = useNavigate();
  const today = dayKey();
  const active = useMemo(() => (data ? data.habits.filter((h) => !h.archivedAt).sort(byOrder) : []), [data]);
  const archivedCount = data ? data.habits.length - active.length : 0;

  return (
    <Page
      title="Gewohnheiten"
      actions={
        <IconButton label="Neue Gewohnheit" onClick={() => navigate('/habits/new')}>
          <Plus size={26} />
        </IconButton>
      }
    >
      <Suspense fallback={<div className="h-40" />}>
        <MoodCard />
      </Suspense>

      {data && active.length === 0 && (
        <EmptyState
          icon={<ListPlus size={48} />}
          title="Noch keine Gewohnheiten"
          action={<PrimaryButton onClick={() => navigate('/habits/new')}>Gewohnheit anlegen</PrimaryButton>}
        />
      )}

      {active.length > 0 && (
        <>
          <p className="mt-5 mb-2 px-1 text-sm text-zinc-500">Reihenfolge mit dem Griff links ändern. Antippen zeigt die Statistik.</p>
          <SortableList items={active} onReorder={(items) => void reorderHabits(items.map((h) => h.id))}>
            {(h, _i, handle) => <HabitListRow habit={h} handle={handle} ctx={contexts.get(h.id)} today={today} />}
          </SortableList>
        </>
      )}

      {archivedCount > 0 && (
        <Link to="/habits/archive" className="mt-6 flex min-h-12 items-center gap-3 rounded-2xl bg-zinc-900 px-4 text-zinc-300 active:bg-zinc-800">
          <Archive size={20} />
          <span className="flex-1">Archiv ({archivedCount})</span>
          <ChevronRight size={20} className="text-zinc-500" />
        </Link>
      )}
    </Page>
  );
}

function HabitListRow({ habit, handle, ctx, today }: { habit: Habit; handle: React.ReactNode; ctx?: HabitContext; today: string }) {
  let info = '';
  if (ctx) {
    if (habit.kind === 'quit') info = sinceLabel(quitStats(habit, ctx.relapseDates, today).days);
    else {
      const s = computeStreak(habit, ctx.values, ctx.isPaused, today);
      if (s.current > 0) info = `${s.current} ${s.unit === 'weeks' ? (s.current === 1 ? 'Woche' : 'Wochen') : s.current === 1 ? 'Tag' : 'Tage'}`;
    }
  }
  return (
    <div className="flex items-center rounded-2xl bg-zinc-900">
      {handle}
      <Link to={`/habits/${habit.id}`} className="flex min-h-16 min-w-0 flex-1 items-center gap-3 rounded-r-2xl py-2 pr-3 active:bg-zinc-800">
        <HabitIcon habit={habit} size={40} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{habit.name}</span>
          <span className="block truncate text-sm text-zinc-400">
            {KIND_LABELS[habit.kind]}
            {habit.kind !== 'quit' && ` · ${frequencyLabel(habit)}`}
          </span>
        </span>
        {info && (
          <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-amber-400">
            {habit.kind !== 'quit' && <Flame size={15} />}
            {info}
          </span>
        )}
        <ChevronRight size={20} className="shrink-0 text-zinc-600" />
      </Link>
    </div>
  );
}
