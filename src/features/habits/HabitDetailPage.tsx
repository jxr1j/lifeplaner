import { Archive, ArchiveRestore, Pencil, Play, Plus, Timer } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { PrimaryButton, SecondaryButton } from '../../components/fields';
import { HabitIcon } from '../../components/HabitIcon';
import { IconButton, Page } from '../../components/Page';
import { ConfirmSheet } from '../../components/Sheet';
import { showToast } from '../../components/Toast';
import { dayTargetLabel, frequencyLabel, KIND_LABELS } from '../../domain/habits';
import { COUNTDOWN_PRESETS_MIN } from '../../domain/timer';
import { useHabitContexts, useHabitData } from '../../hooks/useHabitData';
import { setArchived } from '../../stores/habitStore';
import { SessionList } from '../timer/SessionList';
import { SessionSheet } from '../timer/SessionSheet';
import { startHabitTimer } from '../timer/timerActions';

const HabitStats = lazy(() => import('./HabitStats'));

export function HabitDetailPage() {
  const { id } = useParams();
  const data = useHabitData();
  const contexts = useHabitContexts(data);
  const navigate = useNavigate();
  const [addTime, setAddTime] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [countdownOpen, setCountdownOpen] = useState(false);

  const habit = data?.habits.find((h) => h.id === id);
  const ctx = habit ? contexts.get(habit.id) : undefined;
  if (!data) return null;
  if (!habit || !ctx) {
    return (
      <Page title="Gewohnheit" back>
        <p className="text-zinc-400">Diese Gewohnheit gibt es nicht mehr.</p>
      </Page>
    );
  }
  const running = data.timer?.habitId === habit.id;
  const target = dayTargetLabel(habit);

  return (
    <Page
      title={habit.name}
      back
      actions={
        <IconButton label="Bearbeiten" onClick={() => navigate(`/habits/${habit.id}/edit`)}>
          <Pencil size={22} />
        </IconButton>
      }
    >
      <div className="flex items-center gap-4 pt-1">
        <HabitIcon habit={habit} size={56} />
        <div className="min-w-0">
          <p className="text-sm text-zinc-400">
            {KIND_LABELS[habit.kind]}
            {habit.kind !== 'quit' && ` · ${frequencyLabel(habit)}`}
            {target && ` · ${target}`}
          </p>
          {habit.archivedAt && <p className="mt-1 inline-block rounded bg-zinc-800 px-2 text-sm text-zinc-300">Archiviert</p>}
        </div>
      </div>

      {habit.kind === 'time' && !habit.archivedAt && (
        <div className="mt-4 grid grid-cols-2 gap-2">
          {running ? (
            <PrimaryButton onClick={() => navigate('/timer')}>
              <Timer size={20} /> Timer läuft
            </PrimaryButton>
          ) : (
            <PrimaryButton
              onClick={async () => {
                await startHabitTimer(habit.id);
                navigate('/timer');
              }}
            >
              <Play size={20} fill="currentColor" /> Stoppuhr
            </PrimaryButton>
          )}
          <SecondaryButton onClick={() => setCountdownOpen((o) => !o)} disabled={running}>
            <Timer size={20} /> Countdown
          </SecondaryButton>
          {countdownOpen && !running && (
            <div className="col-span-2 grid grid-cols-4 gap-2">
              {COUNTDOWN_PRESETS_MIN.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={async () => {
                    await startHabitTimer(habit.id, m * 60);
                    navigate('/timer');
                  }}
                  className="min-h-12 rounded-xl border border-zinc-700 font-semibold active:bg-zinc-800"
                >
                  {m} Min.
                </button>
              ))}
            </div>
          )}
          <SecondaryButton className="col-span-2" onClick={() => setAddTime(true)}>
            <Plus size={20} /> Zeit nachtragen
          </SecondaryButton>
        </div>
      )}

      <Suspense fallback={<div className="h-64" />}>
        <HabitStats habit={habit} ctx={ctx} relapses={data.relapses.filter((r) => r.habitId === habit.id)} pauses={data.pauses} />
      </Suspense>

      {habit.kind === 'time' && <SessionList habitId={habit.id} sessions={data.sessions.filter((s) => s.habitId === habit.id)} />}

      <div className="mt-8">
        {habit.archivedAt ? (
          <SecondaryButton
            className="w-full"
            onClick={async () => {
              await setArchived(habit.id, false);
              showToast(`${habit.name} wiederhergestellt`);
            }}
          >
            <ArchiveRestore size={20} /> Aus dem Archiv holen
          </SecondaryButton>
        ) : (
          <SecondaryButton className="w-full text-zinc-300" onClick={() => setConfirmArchive(true)}>
            <Archive size={20} /> Archivieren
          </SecondaryButton>
        )}
      </div>

      <SessionSheet open={addTime} onClose={() => setAddTime(false)} habitId={habit.id} />
      <ConfirmSheet
        open={confirmArchive}
        title={`${habit.name} archivieren?`}
        message="Die Gewohnheit verschwindet aus „Heute“. Statistiken bleiben erhalten, und du kannst sie im Archiv jederzeit zurückholen."
        confirmLabel="Archivieren"
        onClose={() => setConfirmArchive(false)}
        onConfirm={async () => {
          setConfirmArchive(false);
          await setArchived(habit.id, true);
          navigate('/habits', { replace: true });
          showToast(`${habit.name} archiviert`, { label: 'Rückgängig', run: () => void setArchived(habit.id, false) });
        }}
      />
    </Page>
  );
}
