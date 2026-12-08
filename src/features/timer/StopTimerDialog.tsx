import { useEffect, useState } from 'react';
import { DurationField, PrimaryButton, SecondaryButton } from '../../components/fields';
import { Sheet } from '../../components/Sheet';
import { showToast } from '../../components/Toast';
import { formatDurationLong } from '../../lib/format';
import { discardTimer, stopTimer } from '../../stores/timerStore';
import { savedToast, setStopQuestion, subscribeStopQuestion, type StopQuestion } from './timerActions';

/** "Wirklich 6 h 12 Min.?" when a stopwatch ran longer than 4 hours. */
export function StopTimerDialog() {
  const [q, setQ] = useState<StopQuestion | null>(null);
  const [correct, setCorrect] = useState(false);
  const [duration, setDuration] = useState<number | null>(null);
  useEffect(() => subscribeStopQuestion(setQ), []);
  useEffect(() => {
    setCorrect(false);
    setDuration(null);
  }, [q]);

  const close = () => setStopQuestion(null);
  if (!q) return null;
  return (
    <Sheet open onClose={close} title={`Wirklich ${formatDurationLong(q.elapsed)}?`}>
      <p className="px-2 pb-4 text-zinc-400">Der Timer lief über 4 Stunden. Vielleicht hast du vergessen, ihn zu stoppen.</p>
      {correct ? (
        <div className="space-y-3 px-2">
          <DurationField value={duration} onChange={setDuration} label="Richtige Dauer" autoFocus />
          <PrimaryButton
            className="w-full"
            disabled={!duration}
            onClick={async () => {
              close();
              await savedToast(await stopTimer(undefined, Date.now(), duration ?? 0));
            }}
          >
            Speichern
          </PrimaryButton>
        </div>
      ) : (
        <div className="flex flex-col gap-2 px-2">
          <PrimaryButton onClick={() => setCorrect(true)}>Dauer korrigieren</PrimaryButton>
          <SecondaryButton
            onClick={async () => {
              close();
              await savedToast(await stopTimer());
            }}
          >
            Ja, {formatDurationLong(q.elapsed)} speichern
          </SecondaryButton>
          <button
            type="button"
            className="min-h-12 rounded-xl text-base font-semibold text-red-400 active:bg-zinc-800"
            onClick={async () => {
              close();
              await discardTimer();
              showToast('Timer verworfen');
            }}
          >
            Verwerfen
          </button>
        </div>
      )}
    </Sheet>
  );
}
