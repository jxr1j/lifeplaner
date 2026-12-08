import { useLiveQuery } from 'dexie-react-hooks';
import { Play, Square, Timer as TimerIcon } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Toggle } from '../../components/Toggle';
import { HabitIcon } from '../../components/HabitIcon';
import { EmptyState, Page, SectionTitle } from '../../components/Page';
import { db } from '../../db/db';
import { updateSettings, useSettings } from '../../db/settings';
import type { Habit } from '../../db/types';
import { byOrder, habitColor } from '../../domain/habits';
import { COUNTDOWN_PRESETS_MIN, timerState } from '../../domain/timer';
import { useNow } from '../../hooks/useNow';
import { formatClock, formatDuration, formatTime } from '../../lib/format';
import { setCountdown } from '../../stores/timerStore';
import { requestStopTimer, startHabitTimer } from './timerActions';

export function TimerPage() {
  const timer = useLiveQuery(() => db.timer.get('active'), []);
  const habits = useLiveQuery(() => db.habits.toArray(), []);
  const settings = useSettings();
  const now = useNow(250, !!timer);
  const navigate = useNavigate();
  const [pick, setPick] = useState<Habit | null>(null);

  if (timer === undefined && habits === undefined) return null;
  const habit = timer ? habits?.find((h) => h.id === timer.habitId) : undefined;

  if (!timer || !habit) {
    const timeHabits = (habits ?? []).filter((h) => h.kind === 'time' && !h.archivedAt).sort(byOrder);
    return (
      <Page title="Timer" back>
        {timeHabits.length === 0 ? (
          <EmptyState icon={<TimerIcon size={48} />} title="Keine Zeit-Gewohnheit" text="Lege eine Gewohnheit vom Typ „Zeit“ an, um sie zu messen." />
        ) : (
          <>
            <p className="mb-3 px-1 text-zinc-400">Kein Timer läuft. Was möchtest du messen?</p>
            <ul className="space-y-2">
              {timeHabits.map((h) => (
                <li key={h.id} className="rounded-2xl bg-zinc-900 p-2">
                  <div className="flex items-center gap-3">
                    <HabitIcon habit={h} />
                    <span className="min-w-0 flex-1 truncate font-semibold">{h.name}</span>
                    <button type="button" onClick={() => setPick(pick?.id === h.id ? null : h)} className="min-h-12 rounded-xl px-3 text-sm font-semibold text-zinc-300 active:bg-zinc-800">
                      Countdown
                    </button>
                    <button
                      type="button"
                      onClick={() => void startHabitTimer(h.id)}
                      aria-label={`${h.name} starten`}
                      className="flex size-12 items-center justify-center rounded-xl"
                      style={{ background: `${habitColor(h)}2e`, color: habitColor(h) }}
                    >
                      <Play size={22} fill="currentColor" />
                    </button>
                  </div>
                  {pick?.id === h.id && <Presets onPick={(m) => void startHabitTimer(h.id, m * 60)} />}
                </li>
              ))}
            </ul>
          </>
        )}
      </Page>
    );
  }

  const state = timerState(timer, now);
  const color = habitColor(habit);
  const isCountdown = timer.countdown !== undefined;
  const progress = isCountdown ? state.elapsed / (timer.countdown ?? 1) : (state.elapsed % 3600) / 3600;
  const R = 120;
  const C = 2 * Math.PI * R;

  return (
    <Page title="Timer" back>
      <div className="flex flex-col items-center pt-2">
        <button type="button" onClick={() => navigate(`/habits/${habit.id}`)} className="flex min-h-12 items-center gap-3 rounded-xl px-3 active:bg-zinc-900">
          <HabitIcon habit={habit} size={40} />
          <span className="text-xl font-semibold">{habit.name}</span>
        </button>

        <div className="relative my-6 size-72">
          <svg viewBox="0 0 280 280" className="size-full -rotate-90" aria-hidden>
            <circle cx="140" cy="140" r={R} fill="none" stroke="#27272a" strokeWidth="14" />
            <circle
              cx="140"
              cy="140"
              r={R}
              fill="none"
              stroke={color}
              strokeWidth="14"
              strokeLinecap="round"
              strokeDasharray={C}
              strokeDashoffset={C * (1 - Math.min(1, progress))}
              style={{ transition: 'stroke-dashoffset 0.25s linear' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-sm text-zinc-400">{isCountdown ? 'Noch' : 'Läuft seit'}</span>
            <span className="text-6xl font-semibold tabular-nums" role="timer" aria-live="off">
              {formatClock(isCountdown ? (state.remaining ?? 0) : state.elapsed)}
            </span>
            <span className="mt-1 text-sm text-zinc-400">
              Start {formatTime(timer.startedAt)}
              {isCountdown && ` · ${formatDuration(timer.countdown ?? 0)}`}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={async () => {
            await requestStopTimer();
            if (!(await db.timer.get('active'))) navigate(-1);
          }}
          className="flex min-h-16 w-full max-w-xs items-center justify-center gap-3 rounded-2xl text-lg font-semibold text-white active:opacity-90"
          style={{ background: color }}
        >
          <Square size={20} fill="currentColor" /> Stoppen und speichern
        </button>
      </div>

      <SectionTitle>{isCountdown ? 'Countdown ändern' : 'Als Countdown (ab Start)'}</SectionTitle>
      <Presets
        minElapsedMin={Math.ceil(state.elapsed / 60)}
        selected={timer.countdown ? timer.countdown / 60 : undefined}
        onPick={(m) => void setCountdown(m * 60)}
      />
      {isCountdown && (
        <button type="button" onClick={() => void setCountdown(undefined)} className="mt-2 min-h-11 w-full rounded-xl text-sm font-semibold text-zinc-400 active:bg-zinc-900">
          Countdown entfernen (Stoppuhr)
        </button>
      )}
      <p className="mt-3 px-1 text-sm text-zinc-500">
        Am Ende kommen Ton und Vibration, solange die App offen ist (das iPhone kann nicht vibrieren). War sie geschlossen, wird die Zeit beim nächsten Öffnen gutgeschrieben.
      </p>

      <SectionTitle>Optionen</SectionTitle>
      <div className="divide-y divide-zinc-800 rounded-2xl bg-zinc-900">
        <label className="flex min-h-14 items-center gap-3 px-4">
          <span className="flex-1">Bildschirm anlassen beim Countdown</span>
          <Toggle checked={settings.keepScreenOn} onChange={(v) => void updateSettings({ keepScreenOn: v })} label="Bildschirm anlassen" />
        </label>
        <label className="flex min-h-14 items-center gap-3 px-4">
          <span className="flex-1">Ton am Ende</span>
          <Toggle checked={settings.timerSound} onChange={(v) => void updateSettings({ timerSound: v })} label="Ton am Ende" />
        </label>
      </div>
    </Page>
  );
}

function Presets({ onPick, minElapsedMin = 0, selected }: { onPick: (min: number) => void; minElapsedMin?: number; selected?: number }) {
  return (
    <div className="mt-2 grid grid-cols-4 gap-2">
      {COUNTDOWN_PRESETS_MIN.map((m) => (
        <button
          key={m}
          type="button"
          disabled={m <= minElapsedMin && selected !== m}
          onClick={() => onPick(m)}
          className={`min-h-12 rounded-xl border font-semibold disabled:opacity-30 ${
            selected === m ? 'border-accent bg-accent/20 text-indigo-200' : 'border-zinc-700 active:bg-zinc-800'
          }`}
        >
          {m} Min.
        </button>
      ))}
    </div>
  );
}
