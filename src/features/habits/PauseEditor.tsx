import { CalendarOff, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Label, PrimaryButton, inputClass } from '../../components/fields';
import { Sheet } from '../../components/Sheet';
import { SwipeRow } from '../../components/SwipeRow';
import { showToast } from '../../components/Toast';
import { db } from '../../db/db';
import type { Pause } from '../../db/types';
import { addDays, dayKey } from '../../lib/days';
import { formatShortDay } from '../../lib/format';
import { deletePause, savePause } from '../../stores/habitStore';

export function pauseLabel(p: Pause, today = dayKey()): string {
  return p.from === p.to ? formatShortDay(p.from, today) : `${formatShortDay(p.from, today)} – ${formatShortDay(p.to, today)}`;
}

/**
 * Pauses (illness, holidays): paused days break no streak and are left out of the rates.
 * habitId null edits the global pauses.
 */
export function PauseEditor({ habitId, pauses }: { habitId: string | null; pauses: Pause[] }) {
  const [editing, setEditing] = useState<Pause | 'new' | null>(null);
  const own = pauses.filter((p) => p.habitId === habitId).sort((a, b) => b.from.localeCompare(a.from));
  const today = dayKey();

  return (
    <div>
      {own.length > 0 && (
        <ul className="mb-2 overflow-hidden rounded-2xl bg-zinc-900">
          {own.map((p) => (
            <li key={p.id} className="border-b border-zinc-800 last:border-0">
              <SwipeRow
                onTap={() => setEditing(p)}
                onDelete={async () => {
                  await deletePause(p.id);
                  showToast('Pause gelöscht', { label: 'Rückgängig', run: () => void db.pauses.put(p) });
                }}
              >
                <div className="flex min-h-14 items-center gap-3 px-4">
                  <CalendarOff size={18} className="shrink-0 text-zinc-500" />
                  <span className="min-w-0 flex-1">
                    <span className="block">{pauseLabel(p, today)}</span>
                    {p.reason && <span className="block truncate text-sm text-zinc-500">{p.reason}</span>}
                  </span>
                  {p.from <= today && today <= p.to && <span className="rounded bg-zinc-800 px-2 text-xs text-zinc-300">aktiv</span>}
                </div>
              </SwipeRow>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        onClick={() => setEditing('new')}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-700 text-sm font-semibold text-zinc-300 active:bg-zinc-900"
      >
        <Plus size={18} /> Pause festlegen
      </button>
      <PauseSheet pause={editing === 'new' ? null : editing} open={editing !== null} habitId={habitId} onClose={() => setEditing(null)} />
    </div>
  );
}

function PauseSheet({ pause, open, habitId, onClose }: { pause: Pause | null; open: boolean; habitId: string | null; onClose: () => void }) {
  const today = dayKey();
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(addDays(today, 6));
  const [reason, setReason] = useState('');
  useEffect(() => {
    if (!open) return;
    setFrom(pause?.from ?? today);
    setTo(pause?.to ?? addDays(today, 6));
    setReason(pause?.reason ?? '');
  }, [open, pause, today]);

  return (
    <Sheet open={open} onClose={onClose} title={pause ? 'Pause bearbeiten' : habitId ? 'Pause für diese Gewohnheit' : 'Pause für alle Gewohnheiten'}>
      <div className="space-y-4 px-2">
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <Label>Von</Label>
            <input type="date" className={inputClass} value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="block">
            <Label>Bis</Label>
            <input type="date" className={inputClass} value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
        </div>
        <label className="block">
          <Label hint="optional">Grund</Label>
          <input className={inputClass} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="z. B. Ferien, krank" maxLength={60} />
        </label>
        <p className="px-1 text-sm text-zinc-500">Pausierte Tage brechen keine Serie und zählen nicht in die Quote.</p>
        <PrimaryButton
          className="w-full"
          disabled={!from || !to}
          onClick={async () => {
            await savePause({ id: pause?.id, habitId, from, to, reason });
            onClose();
          }}
        >
          Speichern
        </PrimaryButton>
      </div>
    </Sheet>
  );
}
