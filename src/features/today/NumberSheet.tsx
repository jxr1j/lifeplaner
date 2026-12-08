import { useEffect, useState } from 'react';
import { NumberField, PrimaryButton, SecondaryButton } from '../../components/fields';
import { Sheet } from '../../components/Sheet';
import type { DayKey, Habit } from '../../db/types';
import { dayTarget, formatValue } from '../../domain/habits';
import { addToEntry, setEntry } from '../../stores/habitStore';

/** Quick input for number habits: add to the day's value or replace it. */
export function NumberSheet({ habit, date, value, onClose }: { habit: Habit | null; date: DayKey; value: number; onClose: () => void }) {
  const [input, setInput] = useState<number | null>(null);
  useEffect(() => setInput(null), [habit]);
  if (!habit) return null;
  const target = dayTarget(habit);
  const quick = [1, 5, 10, 100, 1000].filter((n) => !target || n <= target / 2).slice(-3);

  return (
    <Sheet open onClose={onClose} title={`${habit.emoji} ${habit.name}`}>
      <div className="space-y-4 px-2">
        <p className="text-zinc-400">
          Bisher: <span className="font-semibold text-zinc-100">{formatValue(habit, value)}</span>
          {target !== undefined && <> von {formatValue(habit, target)}</>}
        </p>
        <NumberField ariaLabel="Wert" value={input} onChange={setInput} decimal placeholder={habit.unit ?? 'Wert'} autoFocus />
        <div className="grid grid-cols-2 gap-2">
          <PrimaryButton
            disabled={!input}
            onClick={async () => {
              await addToEntry(habit.id, date, input ?? 0);
              onClose();
            }}
          >
            Hinzufügen
          </PrimaryButton>
          <SecondaryButton
            disabled={input === null}
            onClick={async () => {
              await setEntry(habit.id, date, input ?? 0);
              onClose();
            }}
          >
            Ersetzen
          </SecondaryButton>
        </div>
        {quick.length > 0 && (
          <div className="flex gap-2">
            {quick.map((n) => (
              <button
                key={n}
                type="button"
                onClick={async () => {
                  await addToEntry(habit.id, date, n);
                  onClose();
                }}
                className="min-h-12 flex-1 rounded-xl border border-zinc-700 font-semibold text-zinc-200 active:bg-zinc-800"
              >
                +{formatValue({ ...habit, unit: undefined }, n)}
              </button>
            ))}
          </div>
        )}
        {value > 0 && (
          <button
            type="button"
            className="min-h-11 w-full rounded-xl text-sm font-semibold text-zinc-400 active:bg-zinc-800"
            onClick={async () => {
              await setEntry(habit.id, date, 0);
              onClose();
            }}
          >
            Auf 0 zurücksetzen
          </button>
        )}
      </div>
    </Sheet>
  );
}
