import { Hand, Timer, Watch } from 'lucide-react';
import { useMemo, useState } from 'react';
import { SectionTitle } from '../../components/Page';
import { SwipeRow } from '../../components/SwipeRow';
import { showToast } from '../../components/Toast';
import type { SessionSource, TimeSession } from '../../db/types';
import { addDays, dayKey } from '../../lib/days';
import { formatDuration, formatShortDay, formatTime, relativeDayLabel } from '../../lib/format';
import { deleteSession, restoreSession } from '../../stores/timerStore';
import { SessionSheet } from './SessionSheet';

const SOURCE: Record<SessionSource, { label: string; icon: typeof Timer }> = {
  stopwatch: { label: 'Stoppuhr', icon: Watch },
  countdown: { label: 'Countdown', icon: Timer },
  manual: { label: 'Nachgetragen', icon: Hand },
};

const PAGE = 30;

/** Session history: date, start, duration; tap to edit, swipe to delete. */
export function SessionList({ habitId, sessions }: { habitId: string; sessions: TimeSession[] }) {
  const [editing, setEditing] = useState<TimeSession | undefined>();
  const [limit, setLimit] = useState(PAGE);
  const sorted = useMemo(() => [...sessions].sort((a, b) => b.date.localeCompare(a.date) || b.start - a.start), [sessions]);
  const today = dayKey();

  return (
    <section aria-label="Sitzungsverlauf">
      <SectionTitle>Sitzungen</SectionTitle>
      {sorted.length === 0 ? (
        <p className="rounded-2xl bg-zinc-900 p-4 text-zinc-400">Noch keine Zeit erfasst.</p>
      ) : (
        <ul className="overflow-hidden rounded-2xl bg-zinc-900">
          {sorted.slice(0, limit).map((s) => {
            const src = SOURCE[s.source];
            const Icon = src.icon;
            return (
              <li key={s.id} className="border-b border-zinc-800 last:border-0">
                <SwipeRow
                  onTap={() => setEditing(s)}
                  onDelete={async () => {
                    await deleteSession(s.id);
                    showToast('Sitzung gelöscht', {
                      label: 'Rückgängig',
                      run: () => void restoreSession(s),
                    });
                  }}
                >
                  <div className="flex min-h-14 items-center gap-3 px-4">
                    <Icon size={18} className="shrink-0 text-zinc-500" aria-label={src.label} />
                    <span className="min-w-0 flex-1">
                      <span className="block">{s.date >= addDays(today, -1) ? relativeDayLabel(s.date, today) : formatShortDay(s.date, today)}</span>
                      <span className="block text-sm text-zinc-500">
                        {s.source === 'manual' ? src.label : `${formatTime(s.start)} · ${src.label}`}
                      </span>
                    </span>
                    <span className="font-semibold tabular-nums">{formatDuration(s.duration)}</span>
                  </div>
                </SwipeRow>
              </li>
            );
          })}
        </ul>
      )}
      {sorted.length > limit && (
        <button type="button" onClick={() => setLimit((l) => l + PAGE)} className="mt-2 min-h-11 w-full rounded-xl text-sm font-semibold text-indigo-300 active:bg-zinc-900">
          Ältere anzeigen
        </button>
      )}
      {sorted.length > 0 && <p className="mt-2 px-1 text-xs text-zinc-500">Antippen zum Bearbeiten, nach links wischen zum Löschen.</p>}
      <SessionSheet open={!!editing} session={editing} habitId={habitId} onClose={() => setEditing(undefined)} />
    </section>
  );
}

