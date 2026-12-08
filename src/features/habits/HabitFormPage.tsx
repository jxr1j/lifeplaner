import { useLiveQuery } from 'dexie-react-hooks';
import { Minus, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { Segmented } from '../../components/Segmented';
import { DurationField, Label, NumberField, PrimaryButton, TextField, inputClass } from '../../components/fields';
import { HabitIcon } from '../../components/HabitIcon';
import { Page } from '../../components/Page';
import { db } from '../../db/db';
import type { DayPart, Frequency, Habit, HabitKind, Weekday } from '../../db/types';
import { DAY_PARTS, HABIT_COLORS, KIND_LABELS, WEEKDAY_SHORT } from '../../domain/habits';
import { useBack } from '../../hooks/useBack';
import { dayKey, isDayKey } from '../../lib/days';
import { createHabit, updateHabit, type HabitInput } from '../../stores/habitStore';

const EMOJIS = ['✅', '💊', '💧', '🏃', '🚶', '💪', '🧘', '📚', '✍️', '🧠', '🎸', '🥗', '🍎', '☕', '🛏️', '🦷', '🧹', '💰', '🌅', '🙏', '📵', '🚭', '🍫', '🍷'];

type FreqType = Frequency['type'];

const KIND_HINT: Record<HabitKind, string> = {
  check: 'Einfach abhaken, z. B. „Kreatin genommen“.',
  number: 'Eine Zahl mit Ziel und Einheit, z. B. 10’000 Schritte.',
  time: 'Zeit mit Ziel, gemessen mit Timer oder nachgetragen.',
  quit: 'Etwas ablegen: zählt die Tage seit dem letzten Rückfall.',
};

const DEFAULT_EMOJI: Record<HabitKind, string> = { check: '✅', number: '🚶', time: '📚', quit: '📵' };

export function HabitFormPage() {
  const { id } = useParams();
  const { key } = useLocation();
  const existing = useLiveQuery(() => (id ? db.habits.get(id) : undefined), [id]);
  if (id && existing === undefined) return null;
  // a fresh form on every visit, even if React reuses the element during a quick back-and-forth
  return <HabitForm key={existing?.id ?? key} habit={existing} />;
}

function HabitForm({ habit }: { habit?: Habit }) {
  const navigate = useNavigate();
  const back = useBack(habit ? `/habits/${habit.id}` : '/habits');
  const [kind, setKind] = useState<HabitKind>(habit?.kind ?? 'check');
  const [name, setName] = useState(habit?.name ?? '');
  const [emoji, setEmoji] = useState(habit?.emoji ?? '');
  const [color, setColor] = useState(habit?.color ?? 'indigo');
  const [target, setTarget] = useState<number | null>(habit?.target ?? null);
  const [unit, setUnit] = useState(habit?.unit ?? '');
  const [freqType, setFreqType] = useState<FreqType>(habit?.frequency.type ?? 'daily');
  const [times, setTimes] = useState(habit?.frequency.type === 'timesPerWeek' ? habit.frequency.times : 3);
  const [days, setDays] = useState<Weekday[]>(habit?.frequency.type === 'weekdays' ? habit.frequency.days : [1, 3, 5]);
  const [dayPart, setDayPart] = useState<DayPart>(habit?.dayPart ?? 'any');
  const [startDate, setStartDate] = useState(habit?.startDate ?? dayKey());
  const [touched, setTouched] = useState(false);

  // the weekly sum only exists for number and time habits
  useEffect(() => {
    if ((kind === 'check' || kind === 'quit') && freqType === 'weeklySum') setFreqType('daily');
  }, [kind, freqType]);

  const freqOptions: { id: FreqType; label: string }[] = [
    { id: 'daily', label: 'Täglich' },
    { id: 'timesPerWeek', label: 'x/Woche' },
    { id: 'weekdays', label: 'Wochentage' },
    ...(kind === 'number' || kind === 'time' ? [{ id: 'weeklySum' as const, label: 'Summe/Woche' }] : []),
  ];

  const errors: string[] = [];
  if (!name.trim()) errors.push('Name fehlt');
  if (freqType === 'weeklySum' && !target) errors.push('Wochenziel fehlt');
  if (freqType === 'weekdays' && days.length === 0) errors.push('Mindestens ein Wochentag');
  if (!isDayKey(startDate)) errors.push('Beginn fehlt');

  const save = async () => {
    setTouched(true);
    if (errors.length) return;
    const frequency: Frequency =
      kind === 'quit'
        ? { type: 'daily' }
        : freqType === 'timesPerWeek'
          ? { type: 'timesPerWeek', times }
          : freqType === 'weekdays'
            ? { type: 'weekdays', days: [...days].sort() }
            : { type: freqType };
    const input: HabitInput = {
      name: name.trim(),
      emoji: emoji.trim() || DEFAULT_EMOJI[kind],
      color,
      kind,
      target: kind === 'number' || kind === 'time' ? (target ?? undefined) : undefined,
      unit: kind === 'number' ? unit.trim() || undefined : undefined,
      frequency,
      dayPart,
      startDate,
    };
    if (habit) {
      await updateHabit(habit.id, input);
      back();
    } else {
      await createHabit(input);
      navigate('/habits', { replace: true });
    }
  };

  const isWeeklySum = freqType === 'weeklySum';

  return (
    <Page title={habit ? 'Gewohnheit bearbeiten' : 'Neue Gewohnheit'} back>
      <form
        className="space-y-5 pt-2"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        {habit ? (
          <p className="rounded-xl bg-zinc-900 px-3 py-2 text-sm text-zinc-400">
            Typ: <span className="font-semibold text-zinc-200">{KIND_LABELS[kind]}</span> (nicht änderbar)
          </p>
        ) : (
          <div>
            <Label>Typ</Label>
            <Segmented label="Typ" value={kind} onChange={setKind} options={(Object.keys(KIND_LABELS) as HabitKind[]).map((k) => ({ id: k, label: KIND_LABELS[k] }))} />
            <p className="mt-1.5 px-1 text-sm text-zinc-500">{KIND_HINT[kind]}</p>
          </div>
        )}

        <div className="flex items-end gap-3">
          <HabitIcon habit={{ emoji: emoji || DEFAULT_EMOJI[kind], color }} size={48} />
          <div className="flex-1">
            <TextField
              label="Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={kind === 'quit' ? 'z. B. Kein Handy im Bett' : kind === 'time' ? 'z. B. Lesen' : kind === 'number' ? 'z. B. Schritte' : 'z. B. Kreatin genommen'}
              autoFocus={!habit}
              enterKeyHint="done"
              maxLength={60}
            />
          </div>
        </div>

        <div>
          <Label hint="oder eigenes eintippen">Icon</Label>
          <div className="flex gap-2">
            <input
              aria-label="Eigenes Emoji"
              value={emoji}
              onChange={(e) => setEmoji([...e.target.value].slice(-2).join(''))}
              placeholder="🙂"
              className={`${inputClass} w-16 shrink-0 text-center text-2xl`}
            />
            <div className="scrollbar-none -mr-4 flex gap-1 overflow-x-auto pr-4">
              {EMOJIS.map((e) => (
                <button
                  key={e}
                  type="button"
                  onClick={() => setEmoji(e)}
                  aria-label={`Icon ${e}`}
                  className={`flex size-12 shrink-0 items-center justify-center rounded-xl text-2xl ${emoji === e ? 'bg-zinc-700' : 'bg-zinc-900 active:bg-zinc-800'}`}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <Label>Farbe</Label>
          <div className="flex flex-wrap gap-2">
            {Object.entries(HABIT_COLORS).map(([key, hex]) => (
              <button
                key={key}
                type="button"
                onClick={() => setColor(key)}
                aria-label={`Farbe ${key}`}
                aria-pressed={color === key}
                className="flex size-11 items-center justify-center rounded-full"
                style={{ boxShadow: color === key ? `0 0 0 3px #09090b, 0 0 0 5px ${hex}` : undefined }}
              >
                <span className="size-9 rounded-full" style={{ background: hex }} />
              </button>
            ))}
          </div>
        </div>

        {kind !== 'quit' && (
          <div className="space-y-3">
            <div>
              <Label>Häufigkeit</Label>
              <Segmented label="Häufigkeit" value={freqType} onChange={setFreqType} options={freqOptions} />
            </div>
            {freqType === 'timesPerWeek' && (
              <div className="flex items-center justify-between rounded-xl bg-zinc-900 px-3 py-2">
                <span className="text-zinc-300">Mal pro Woche</span>
                <div className="flex items-center gap-2">
                  <button type="button" aria-label="Weniger" onClick={() => setTimes((t) => Math.max(1, t - 1))} className="flex size-11 items-center justify-center rounded-full bg-zinc-800 active:bg-zinc-700">
                    <Minus size={20} />
                  </button>
                  <span className="w-8 text-center text-xl font-semibold tabular-nums">{times}</span>
                  <button type="button" aria-label="Mehr" onClick={() => setTimes((t) => Math.min(7, t + 1))} className="flex size-11 items-center justify-center rounded-full bg-zinc-800 active:bg-zinc-700">
                    <Plus size={20} />
                  </button>
                </div>
              </div>
            )}
            {freqType === 'weekdays' && (
              <div className="flex gap-1">
                {([1, 2, 3, 4, 5, 6, 7] as Weekday[]).map((d) => {
                  const on = days.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setDays(on ? days.filter((x) => x !== d) : [...days, d])}
                      className={`h-12 flex-1 rounded-xl font-semibold ${on ? 'bg-accent text-white' : 'bg-zinc-900 text-zinc-400 active:bg-zinc-800'}`}
                    >
                      {WEEKDAY_SHORT[d]}
                    </button>
                  );
                })}
              </div>
            )}
            <p className="px-1 text-sm text-zinc-500">
              {freqType === 'daily' && 'Jeden Tag fällig. Die Serie zählt Tage.'}
              {freqType === 'timesPerWeek' && 'Jeden Tag sichtbar, bis das Wochenziel erreicht ist. Die Serie zählt erfüllte Wochen.'}
              {freqType === 'weekdays' && 'Nur an diesen Tagen fällig. Die Serie zählt nur diese Tage.'}
              {freqType === 'weeklySum' && 'Alle Einträge der Woche (Mo–So) werden zusammengezählt. Die Serie zählt erfüllte Wochen.'}
            </p>
          </div>
        )}

        {kind === 'number' && (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label hint={isWeeklySum ? undefined : 'optional'}>{isWeeklySum ? 'Ziel pro Woche' : 'Ziel pro Tag'}</Label>
              <NumberField ariaLabel="Ziel" value={target} onChange={setTarget} decimal placeholder="10’000" />
            </div>
            <TextField label="Einheit" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="Schritte" maxLength={20} />
          </div>
        )}
        {kind === 'time' && (
          <DurationField label={isWeeklySum ? 'Ziel pro Woche' : 'Ziel pro Tag (optional)'} value={target} onChange={setTarget} />
        )}

        <div>
          <Label>Tageszeit</Label>
          <Segmented label="Tageszeit" value={dayPart} onChange={setDayPart} options={DAY_PARTS} />
        </div>

        <label className="block">
          <Label hint={kind === 'quit' ? 'ab hier wird gezählt' : 'ab hier zählt die Statistik'}>Beginn</Label>
          <input type="date" value={startDate} max={dayKey()} onChange={(e) => setStartDate(e.target.value)} className={inputClass} />
        </label>

        {touched && errors.length > 0 && <p className="px-1 text-sm text-red-400">{errors.join(' · ')}</p>}

        <PrimaryButton type="submit" className="w-full">
          {habit ? 'Speichern' : 'Anlegen'}
        </PrimaryButton>
      </form>
    </Page>
  );
}
