import { useLiveQuery } from 'dexie-react-hooks';
import { CalendarPlus, Check, Gift, Pencil, Phone, Plus, Send, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { PrimaryButton, SecondaryButton } from '../../components/fields';
import { IconButton, Page, SectionTitle } from '../../components/Page';
import { ConfirmSheet } from '../../components/Sheet';
import { showToast } from '../../components/Toast';
import { db } from '../../db/db';
import { birthdayLabel, currentAge, nextBirthday, whenLabel } from '../../domain/birthdays';
import { dayKey } from '../../lib/days';
import { formatLongDay } from '../../lib/format';
import { addGift, deleteGift, deletePerson, toggleGift } from '../../stores/peopleStore';
import { exportPersonIcs } from '../calendar/icsActions';
import { Avatar } from './Avatar';
import { CongratsSheet } from './CongratsSheet';

export default function PersonPage() {
  const { id } = useParams();
  // wrapped so "still loading" (undefined) differs from "not found" ({ person: undefined })
  const result = useLiveQuery(async () => ({ person: id ? await db.people.get(id) : undefined }), [id]);
  const person = result?.person;
  const navigate = useNavigate();
  const [congrats, setCongrats] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [idea, setIdea] = useState('');
  const today = dayKey();

  if (!person) {
    return result ? (
      <Page title="Geburtstag" back>
        <p className="text-zinc-400">Diese Person gibt es nicht mehr.</p>
      </Page>
    ) : null;
  }
  const next = nextBirthday(person, today);
  const age = currentAge(person, today);
  const openGifts = person.gifts.filter((g) => !g.done);
  const doneGifts = person.gifts.filter((g) => g.done);

  const submitIdea = async () => {
    if (!idea.trim()) return;
    await addGift(person.id, idea);
    setIdea('');
  };

  return (
    <Page
      title={person.name}
      back
      actions={
        <IconButton label="Bearbeiten" onClick={() => navigate(`/birthdays/${person.id}/edit`)}>
          <Pencil size={22} />
        </IconButton>
      }
    >
      <div className="flex items-center gap-4 pt-1">
        <Avatar name={person.name} size={64} />
        <div className="min-w-0">
          <p className="text-lg font-semibold">{birthdayLabel(person)}</p>
          {age !== undefined && <p className="text-zinc-400">{age} Jahre alt</p>}
        </div>
      </div>

      <div className={`mt-4 rounded-2xl p-4 ${next.daysUntil === 0 ? 'bg-accent/20' : 'bg-zinc-900'}`}>
        <p className="text-2xl font-semibold">
          {next.daysUntil === 0 ? '🎂 Heute!' : `🎂 ${capitalize(whenLabel(next.daysUntil))}`}
        </p>
        <p className="mt-1 text-zinc-400">
          {formatLongDay(next.date, today)}
          {next.age !== undefined && ` · wird ${next.age}`}
        </p>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <PrimaryButton onClick={() => setCongrats(true)}>
          <Send size={18} /> Gratulieren
        </PrimaryButton>
        <SecondaryButton onClick={() => void exportPersonIcs(person)}>
          <CalendarPlus size={18} /> In Kalender
        </SecondaryButton>
      </div>
      {person.phone && (
        <a href={`tel:${person.phone.replace(/[^\d+]/g, '')}`} className="mt-2 flex min-h-12 items-center gap-3 rounded-xl bg-zinc-900 px-4 text-zinc-300 active:bg-zinc-800">
          <Phone size={18} className="text-zinc-500" /> {person.phone}
        </a>
      )}

      <SectionTitle>Geschenkideen</SectionTitle>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void submitIdea();
        }}
      >
        <input
          value={idea}
          onChange={(e) => setIdea(e.target.value)}
          placeholder="Neue Idee, z. B. Buch von …"
          aria-label="Neue Geschenkidee"
          enterKeyHint="done"
          maxLength={120}
          className="h-12 min-w-0 flex-1 rounded-xl bg-zinc-900 px-3 text-base outline-none placeholder:text-zinc-500 focus:ring-2 focus:ring-accent"
        />
        <button type="submit" aria-label="Idee hinzufügen" disabled={!idea.trim()} className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-accent text-white disabled:opacity-40">
          <Plus size={22} />
        </button>
      </form>
      {person.gifts.length === 0 ? (
        <p className="mt-2 flex items-center gap-2 px-1 text-sm text-zinc-500">
          <Gift size={16} /> Noch keine Ideen notiert.
        </p>
      ) : (
        <ul className="mt-2 overflow-hidden rounded-2xl bg-zinc-900">
          {[...openGifts, ...doneGifts].map((g) => (
            <li key={g.id} className="flex items-center gap-1 border-b border-zinc-800 last:border-0">
              <button
                type="button"
                role="checkbox"
                aria-checked={g.done}
                aria-label={g.done ? `${g.text}: geschenkt` : `${g.text} als geschenkt markieren`}
                onClick={() => void toggleGift(person.id, g.id)}
                className="flex min-h-14 min-w-0 flex-1 items-center gap-3 px-4 text-left active:bg-zinc-800"
              >
                <span className={`flex size-6 shrink-0 items-center justify-center rounded-md border-2 ${g.done ? 'border-accent bg-accent' : 'border-zinc-600'}`}>
                  {g.done && <Check size={16} strokeWidth={3} className="text-white" />}
                </span>
                <span className={`min-w-0 flex-1 ${g.done ? 'text-zinc-500 line-through' : ''}`}>{g.text}</span>
              </button>
              <button
                type="button"
                aria-label={`${g.text} löschen`}
                onClick={async () => {
                  await deleteGift(person.id, g.id);
                  showToast('Idee gelöscht', { label: 'Rückgängig', run: () => void db.people.update(person.id, { gifts: person.gifts }) });
                }}
                className="flex size-12 shrink-0 items-center justify-center text-zinc-500 active:text-zinc-200"
              >
                <X size={18} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {doneGifts.length > 0 && <p className="mt-2 px-1 text-xs text-zinc-500">Abgehakte Ideen sind erledigt bzw. geschenkt.</p>}

      <button
        type="button"
        onClick={() => setConfirmDelete(true)}
        className="mt-8 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-base font-semibold text-red-400 active:bg-zinc-900"
      >
        <Trash2 size={18} /> Person löschen
      </button>

      {/* shortly before the birthday the coming age, otherwise the current one */}
      <CongratsSheet person={person} age={next.daysUntil <= 7 ? next.age : age} open={congrats} onClose={() => setCongrats(false)} />
      <ConfirmSheet
        open={confirmDelete}
        title={`${person.name} löschen?`}
        message="Geburtstag und Geschenkideen werden gelöscht. Einen bereits importierten Kalender-Termin musst du in der Kalender-App selbst löschen."
        confirmLabel="Löschen"
        onClose={() => setConfirmDelete(false)}
        onConfirm={async () => {
          setConfirmDelete(false);
          const removed = await deletePerson(person.id);
          navigate('/birthdays', { replace: true });
          if (removed) showToast(`${removed.name} gelöscht`, { label: 'Rückgängig', run: () => void db.people.put(removed) });
        }}
      />
    </Page>
  );
}

const capitalize = (s: string) => s.charAt(0).toLocaleUpperCase('de') + s.slice(1);
