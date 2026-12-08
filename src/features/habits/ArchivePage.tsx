import { useLiveQuery } from 'dexie-react-hooks';
import { Archive, ArchiveRestore, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { HabitIcon } from '../../components/HabitIcon';
import { EmptyState, Page } from '../../components/Page';
import { ConfirmSheet } from '../../components/Sheet';
import { showToast } from '../../components/Toast';
import { db } from '../../db/db';
import type { Habit } from '../../db/types';
import { KIND_LABELS } from '../../domain/habits';
import { deleteHabit, setArchived } from '../../stores/habitStore';

export function ArchivePage() {
  const archived = useLiveQuery(async () => (await db.habits.toArray()).filter((h) => h.archivedAt).sort((a, b) => (b.archivedAt ?? 0) - (a.archivedAt ?? 0)), []);
  const [toDelete, setToDelete] = useState<Habit | null>(null);

  return (
    <Page title="Archiv" back>
      <p className="mb-4 px-1 text-sm text-zinc-400">Archivierte Gewohnheiten erscheinen nicht mehr in „Heute“. Ihre Daten und Statistiken bleiben erhalten.</p>
      {archived?.length === 0 && <EmptyState icon={<Archive size={48} />} title="Archiv ist leer" />}
      <ul className="space-y-2">
        {archived?.map((h) => (
          <li key={h.id} className="flex items-center gap-3 rounded-2xl bg-zinc-900 py-2 pr-2 pl-3">
            <HabitIcon habit={h} size={40} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{h.name}</span>
              <span className="block text-sm text-zinc-400">{KIND_LABELS[h.kind]}</span>
            </span>
            <button
              type="button"
              onClick={async () => {
                await setArchived(h.id, false);
                showToast(`${h.name} wiederhergestellt`);
              }}
              className="flex min-h-12 items-center gap-1.5 rounded-xl bg-zinc-800 px-3 text-sm font-semibold active:bg-zinc-700"
            >
              <ArchiveRestore size={18} /> Zurückholen
            </button>
            <button type="button" aria-label={`${h.name} endgültig löschen`} onClick={() => setToDelete(h)} className="flex size-12 items-center justify-center rounded-xl text-red-400 active:bg-zinc-800">
              <Trash2 size={20} />
            </button>
          </li>
        ))}
      </ul>
      <ConfirmSheet
        open={!!toDelete}
        title={`${toDelete?.name ?? ''} endgültig löschen?`}
        message="Alle Einträge, Zeiten und Rückfälle dieser Gewohnheit werden gelöscht. Das lässt sich nicht rückgängig machen."
        confirmLabel="Endgültig löschen"
        onClose={() => setToDelete(null)}
        onConfirm={async () => {
          if (toDelete) await deleteHabit(toDelete.id);
          setToDelete(null);
        }}
      />
    </Page>
  );
}
