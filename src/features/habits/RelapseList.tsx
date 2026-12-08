import { Plus, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Label, PrimaryButton, inputClass } from '../../components/fields';
import { Sheet } from '../../components/Sheet';
import { SwipeRow } from '../../components/SwipeRow';
import { showToast } from '../../components/Toast';
import { db } from '../../db/db';
import type { Relapse } from '../../db/types';
import { dayKey, daysBetween } from '../../lib/days';
import { formatLongDay } from '../../lib/format';
import { addRelapse, deleteRelapse, updateRelapse } from '../../stores/habitStore';

/** Relapse history of a quit habit: tap to change the date, swipe to delete. */
export function RelapseList({ habitId, relapses }: { habitId: string; relapses: Relapse[] }) {
  const [editing, setEditing] = useState<Relapse | 'new' | null>(null);
  const sorted = useMemo(() => [...relapses].sort((a, b) => b.date.localeCompare(a.date)), [relapses]);
  const today = dayKey();

  return (
    <div>
      {sorted.length === 0 ? (
        <p className="mb-2 rounded-2xl bg-zinc-900 p-4 text-zinc-400">Noch kein Rückfall – weiter so!</p>
      ) : (
        <ul className="mb-2 overflow-hidden rounded-2xl bg-zinc-900">
          {sorted.map((r, i) => {
            const next = i === 0 ? today : sorted[i - 1].date;
            const gap = daysBetween(r.date, next);
            return (
              <li key={r.id} className="border-b border-zinc-800 last:border-0">
                <SwipeRow
                  onTap={() => setEditing(r)}
                  onDelete={async () => {
                    await deleteRelapse(r.id);
                    showToast('Rückfall gelöscht', { label: 'Rückgängig', run: () => void db.relapses.put(r) });
                  }}
                >
                  <div className="flex min-h-14 items-center gap-3 px-4">
                    <RotateCcw size={18} className="shrink-0 text-red-400" />
                    <span className="min-w-0 flex-1">{formatLongDay(r.date, today)}</span>
                    <span className="text-sm text-zinc-500">{i === 0 ? `seit ${gap} T.` : `${gap} T. bis zum nächsten`}</span>
                  </div>
                </SwipeRow>
              </li>
            );
          })}
        </ul>
      )}
      <button
        type="button"
        onClick={() => setEditing('new')}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-700 text-sm font-semibold text-zinc-300 active:bg-zinc-900"
      >
        <Plus size={18} /> Rückfall nachtragen
      </button>
      <RelapseSheet habitId={habitId} relapse={editing === 'new' ? null : editing} open={editing !== null} onClose={() => setEditing(null)} />
    </div>
  );
}

function RelapseSheet({ habitId, relapse, open, onClose }: { habitId: string; relapse: Relapse | null; open: boolean; onClose: () => void }) {
  const today = dayKey();
  const [date, setDate] = useState(today);
  useEffect(() => {
    if (open) setDate(relapse?.date ?? today);
  }, [open, relapse, today]);
  return (
    <Sheet open={open} onClose={onClose} title={relapse ? 'Rückfall bearbeiten' : 'Rückfall nachtragen'}>
      <div className="space-y-4 px-2">
        <label className="block">
          <Label>Datum</Label>
          <input type="date" className={inputClass} value={date} max={today} onChange={(e) => setDate(e.target.value)} />
        </label>
        <PrimaryButton
          className="w-full"
          disabled={!date || date > today}
          onClick={async () => {
            if (relapse) await updateRelapse(relapse.id, date);
            else await addRelapse(habitId, date);
            onClose();
          }}
        >
          Speichern
        </PrimaryButton>
      </div>
    </Sheet>
  );
}
