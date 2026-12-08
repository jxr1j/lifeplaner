import { CalendarDays, ChevronLeft, ChevronRight, ListPlus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { EmptyState, IconButton, Page, SectionTitle } from '../../components/Page';
import { PrimaryButton } from '../../components/fields';
import { showToast } from '../../components/Toast';
import type { DayKey, Habit } from '../../db/types';
import { groupByDayPart, isVisibleOn, isWeekly, weekProgress } from '../../domain/habits';
import { quitStats } from '../../domain/quit';
import { computeStreak } from '../../domain/streaks';
import { useHabitContexts, useHabitData } from '../../hooks/useHabitData';
import { useNow } from '../../hooks/useNow';
import { addDays, dayKey, isDayKey, weekStart } from '../../lib/days';
import { formatLongDay, relativeDayLabel } from '../../lib/format';
import { addRelapse, deleteRelapse, toggleCheck } from '../../stores/habitStore';
import { BirthdayCards } from '../birthdays/BirthdayCards';
import { SessionSheet } from '../timer/SessionSheet';
import { requestStopTimer, startHabitTimer } from '../timer/timerActions';
import { DayFooter } from './DayFooter';
import { HabitRow } from './HabitRow';
import { NumberSheet } from './NumberSheet';

export function TodayPage() {
  const data = useHabitData();
  // every second only while a timer runs; otherwise often enough to roll over at midnight
  const now = useNow(data?.timer ? 1000 : 30_000);
  const today = dayKey(now);
  const [params, setParams] = useSearchParams();
  const requested = params.get('d');
  const date: DayKey = requested && isDayKey(requested) && requested < today ? requested : today;
  const isToday = date === today;
  const navigate = useNavigate();

  const contexts = useHabitContexts(data);
  const [numberHabit, setNumberHabit] = useState<Habit | null>(null);
  const [timeHabit, setTimeHabit] = useState<Habit | null>(null);

  const goTo = (d: DayKey) => setParams(d >= today ? {} : { d }, { replace: true });

  const visible = useMemo(() => (data ? data.habits.filter((h) => isVisibleOn(h, date)) : []), [data, date]);
  const groups = useMemo(() => groupByDayPart(visible), [visible]);
  const activeCount = data?.habits.filter((h) => !h.archivedAt).length ?? 0;

  const title = isToday ? 'Heute' : relativeDayLabel(date, today);

  return (
    <Page
      title={title}
      actions={
        <>
          <IconButton label="Vorheriger Tag" onClick={() => goTo(addDays(date, -1))}>
            <ChevronLeft size={26} />
          </IconButton>
          <label className="relative flex size-12 items-center justify-center rounded-full text-zinc-300 active:bg-zinc-800" aria-label="Datum wählen">
            <CalendarDays size={22} />
            <input
              type="date"
              value={date}
              max={today}
              onChange={(e) => isDayKey(e.target.value) && goTo(e.target.value)}
              className="absolute inset-0 opacity-0"
            />
          </label>
          <IconButton label="Nächster Tag" onClick={() => !isToday && goTo(addDays(date, 1))}>
            <ChevronRight size={26} className={isToday ? 'opacity-30' : ''} />
          </IconButton>
        </>
      }
    >
      <p className="-mt-1 mb-3 px-1 text-sm text-zinc-400">
        {formatLongDay(date, today)}
        {!isToday && (
          <button type="button" onClick={() => goTo(today)} className="ml-2 font-semibold text-indigo-300">
            Zu heute
          </button>
        )}
      </p>

      {isToday && <BirthdayCards today={today} />}

      {data && activeCount === 0 && (
        <EmptyState
          icon={<ListPlus size={48} />}
          title="Noch keine Gewohnheiten"
          text="Lege deine erste Gewohnheit an – abhaken, zählen, Zeit messen oder etwas ablegen."
          action={<PrimaryButton onClick={() => navigate('/habits/new')}>Gewohnheit anlegen</PrimaryButton>}
        />
      )}
      {data && activeCount > 0 && visible.length === 0 && (
        <p className="rounded-2xl bg-zinc-900 p-4 text-zinc-400">An diesem Tag ist keine Gewohnheit fällig.</p>
      )}

      {data &&
        groups.map((g) => (
          <section key={g.part} aria-label={g.label}>
            <SectionTitle>{g.label}</SectionTitle>
            <ul className="space-y-2">
              {g.habits.map((h) => {
                const ctx = contexts.get(h.id);
                if (!ctx) return null;
                const week = isWeekly(h.frequency) ? weekProgress(h, weekStart(date), ctx.values, ctx.isPaused) : undefined;
                return (
                  <li key={h.id}>
                    <HabitRow
                      habit={h}
                      date={date}
                      isToday={isToday}
                      value={ctx.values.get(date) ?? 0}
                      week={week}
                      streak={h.kind === 'quit' ? undefined : computeStreak(h, ctx.values, ctx.isPaused, date)}
                      quit={h.kind === 'quit' ? quitStats(h, ctx.relapseDates, date) : undefined}
                      paused={ctx.isPaused(date)}
                      timer={data.timer}
                      now={now}
                      onToggle={() => void toggleCheck(h.id, date)}
                      onNumber={() => setNumberHabit(h)}
                      onStart={() => void startHabitTimer(h.id)}
                      onStop={() => void requestStopTimer()}
                      onAddTime={() => setTimeHabit(h)}
                      onRelapse={async () => {
                        const id = await addRelapse(h.id, date);
                        showToast(`Rückfall am ${relativeDayLabel(date, today)} erfasst – morgen ist ein neuer Tag.`, {
                          label: 'Rückgängig',
                          run: () => void deleteRelapse(id),
                        });
                      }}
                    />
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

      {data && activeCount > 0 && (
        <p className="mt-4 text-center">
          <Link to="/habits/new" className="inline-flex min-h-11 items-center px-3 text-sm font-semibold text-indigo-300">
            + Gewohnheit anlegen
          </Link>
        </p>
      )}

      <DayFooter date={date} />

      <NumberSheet
        habit={numberHabit}
        date={date}
        value={numberHabit ? (contexts.get(numberHabit.id)?.values.get(date) ?? 0) : 0}
        onClose={() => setNumberHabit(null)}
      />
      {timeHabit && <SessionSheet open habitId={timeHabit.id} date={date} onClose={() => setTimeHabit(null)} />}
    </Page>
  );
}
