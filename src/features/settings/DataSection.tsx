import { useLiveQuery } from 'dexie-react-hooks';
import { AlertTriangle, Download, FileSpreadsheet, Upload } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { SectionTitle } from '../../components/Page';
import { ConfirmSheet } from '../../components/Sheet';
import { showToast } from '../../components/Toast';
import { ListButton } from '../../components/fields';
import { db } from '../../db/db';
import { getSettings, updateSettings } from '../../db/settings';
import { BackupError, backupFileName, createBackup, entriesCsv, parseBackup, restoreBackup, sessionsCsv, type Backup } from '../../domain/backup';
import { dayKey } from '../../lib/days';
import { saveFile } from '../../lib/files';
import { agoLabel, formatLongDay, formatTime, plural } from '../../lib/format';

/** Older than this, the last-backup line turns into a warning. */
const BACKUP_WARN_DAYS = 30;

export default function DataSection() {
  const state = useLiveQuery(async () => {
    const [settings, habits, people] = await Promise.all([getSettings(), db.habits.count(), db.people.count()]);
    return { lastBackupAt: settings.lastBackupAt, hasData: habits + people > 0 };
  });
  const fileInput = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Backup | null>(null);

  const exportJson = async () => {
    const backup = await createBackup(db);
    const result = await saveFile(backupFileName('json'), JSON.stringify(backup, null, 1), 'application/json');
    if (result === 'cancelled') return;
    await updateSettings({ lastBackupAt: backup.exportedAt });
    if (result === 'downloaded') showToast('Backup gespeichert');
  };

  const exportCsv = async (kind: 'entries' | 'sessions') => {
    const habits = await db.habits.toArray();
    const csv =
      kind === 'entries'
        ? entriesCsv(habits, await db.entries.toArray(), await db.relapses.toArray())
        : sessionsCsv(habits, await db.sessions.toArray());
    const result = await saveFile(backupFileName(kind), csv, 'text/csv');
    if (result === 'downloaded') showToast('CSV gespeichert');
  };

  const readFile = async (file: File) => {
    try {
      setPending(parseBackup(JSON.parse(await file.text())));
    } catch (e) {
      showToast(e instanceof BackupError ? e.message : 'Die Datei konnte nicht gelesen werden.', undefined, 5000);
    }
  };

  const restore = async () => {
    if (!pending) return;
    const backup = pending;
    setPending(null);
    try {
      await restoreBackup(db, backup);
      showToast('Backup geladen');
    } catch {
      showToast('Laden fehlgeschlagen – deine Daten sind unverändert.', undefined, 5000);
    }
  };

  const last = state?.lastBackupAt;
  const old = last === undefined || Date.now() - last > BACKUP_WARN_DAYS * 86_400_000;
  const warn = state !== undefined && state.hasData && old;

  return (
    <>
      <SectionTitle>Daten</SectionTitle>
      <div className="overflow-hidden rounded-2xl bg-zinc-900">
        {state && (
          <p className={`flex items-start gap-2 px-4 pt-4 text-sm ${warn ? 'text-amber-300' : 'text-zinc-400'}`}>
            {warn && <AlertTriangle size={18} className="mt-px shrink-0" aria-hidden />}
            <span>
              {last === undefined ? 'Noch kein Backup gemacht.' : `Letztes Backup: ${agoLabel(last)}.`}
              {warn && ' Deine Daten liegen nur auf diesem Gerät – sichere sie ab und zu, z. B. in iCloud Drive oder Google Drive.'}
            </span>
          </p>
        )}
        <div className="divide-y divide-zinc-800 pt-2">
          <ListButton onClick={() => void exportJson()}>
            <Row icon={<Download size={20} className="text-zinc-400" />} title="Backup speichern" text="Alle Daten als JSON-Datei" />
          </ListButton>
          <ListButton onClick={() => fileInput.current?.click()}>
            <Row icon={<Upload size={20} className="text-zinc-400" />} title="Backup laden" text="Ersetzt die Daten auf diesem Gerät" />
          </ListButton>
          <ListButton onClick={() => void exportCsv('entries')}>
            <Row icon={<FileSpreadsheet size={20} className="text-zinc-400" />} title="Einträge als CSV" text="Abgehakt, Zahlen und Rückfälle" />
          </ListButton>
          <ListButton onClick={() => void exportCsv('sessions')}>
            <Row icon={<FileSpreadsheet size={20} className="text-zinc-400" />} title="Zeiten als CSV" text="Alle Zeitsitzungen" />
          </ListButton>
        </div>
      </div>
      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        className="hidden"
        aria-label="Backup-Datei wählen"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) void readFile(file);
        }}
      />
      <ConfirmSheet
        open={pending !== null}
        title="Backup laden?"
        message={pending ? restoreMessage(pending) : ''}
        confirmLabel="Daten ersetzen"
        onConfirm={() => void restore()}
        onClose={() => setPending(null)}
      />
    </>
  );
}

function Row({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <span className="flex items-center gap-3">
      {icon}
      <span>
        <span className="block">{title}</span>
        <span className="block text-sm text-zinc-500">{text}</span>
      </span>
    </span>
  );
}

function restoreMessage(b: Backup): string {
  const d = b.data;
  const when = `${formatLongDay(dayKey(b.exportedAt))}, ${formatTime(b.exportedAt)}`;
  return (
    `Backup vom ${when} Uhr mit ${plural(d.habits.length, 'Gewohnheit', 'Gewohnheiten')} und ${plural(d.people.length, 'Geburtstag', 'Geburtstagen')}. ` +
    'Alle Daten auf diesem Gerät werden dadurch ersetzt.'
  );
}
