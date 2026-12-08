import { useEffect, useState } from 'react';
import { DurationField, Label, PrimaryButton, inputClass } from '../../components/fields';
import { Sheet } from '../../components/Sheet';
import { showToast } from '../../components/Toast';
import type { DayKey, TimeSession } from '../../db/types';
import { dayKey } from '../../lib/days';
import { formatDuration } from '../../lib/format';
import { addManualSession, deleteSession, restoreSession, updateSession } from '../../stores/timerStore';

const pad = (n: number) => String(n).padStart(2, '0');
const timeOf = (ts: number) => {
  const d = new Date(ts);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** Add time manually (date + duration, optional start) or edit / delete an existing session. */
export function SessionSheet({
  open,
  onClose,
  habitId,
  date,
  session,
}: {
  open: boolean;
  onClose: () => void;
  habitId: string;
  /** default day for a new entry */
  date?: DayKey;
  /** edit this session instead of adding one */
  session?: TimeSession;
}) {
  const [day, setDay] = useState<DayKey>(date ?? dayKey());
  const [time, setTime] = useState('');
  const [duration, setDuration] = useState<number | null>(null);

  useEffect(() => {
    if (!open) return;
    if (session) {
      setDay(session.date);
      setTime(session.noTime ? '' : timeOf(session.start));
      setDuration(session.duration);
    } else {
      setDay(date ?? dayKey());
      setTime('');
      setDuration(null);
    }
  }, [open, session, date]);

  const today = dayKey();
  const valid = !!duration && duration > 0 && !!day && day <= today;

  const save = async () => {
    if (!valid || !duration) return;
    if (session) {
      await updateSession(session.id, { date: day, startTime: time || undefined, duration });
      showToast('Sitzung gespeichert');
    } else {
      await addManualSession(habitId, day, duration, time || undefined);
      showToast(`${formatDuration(duration)} nachgetragen`);
    }
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title={session ? 'Sitzung bearbeiten' : 'Zeit nachtragen'}>
      <div className="space-y-4 px-2">
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <Label>Datum</Label>
            <input type="date" className={inputClass} value={day} max={today} onChange={(e) => setDay(e.target.value)} />
          </label>
          <label className="block">
            <Label hint="optional">Start</Label>
            <input type="time" className={inputClass} value={time} onChange={(e) => setTime(e.target.value)} />
          </label>
        </div>
        <DurationField value={duration} onChange={setDuration} autoFocus={!session} />
        <PrimaryButton className="w-full" disabled={!valid} onClick={() => void save()}>
          {session ? 'Speichern' : 'Nachtragen'}
        </PrimaryButton>
        {session && (
          <button
            type="button"
            className="min-h-12 w-full rounded-xl text-base font-semibold text-red-400 active:bg-zinc-800"
            onClick={async () => {
              const copy = session;
              await deleteSession(copy.id);
              onClose();
              showToast('Sitzung gelöscht', {
                label: 'Rückgängig',
                run: () => void restoreSession(copy),
              });
            }}
          >
            Sitzung löschen
          </button>
        )}
      </div>
    </Sheet>
  );
}
