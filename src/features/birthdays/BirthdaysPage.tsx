import { useLiveQuery } from 'dexie-react-hooks';
import { Cake, ChevronRight, Plus, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { PrimaryButton } from '../../components/fields';
import { EmptyState, IconButton, Page } from '../../components/Page';
import { db } from '../../db/db';
import { birthdayLabel, sortByNextBirthday, whenLabel } from '../../domain/birthdays';
import { dayKey } from '../../lib/days';
import { Avatar } from './Avatar';

export default function BirthdaysPage() {
  const people = useLiveQuery(() => db.people.toArray(), []);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const today = dayKey();

  const sorted = useMemo(() => sortByNextBirthday(people ?? [], today), [people, today]);
  const q = query.trim().toLocaleLowerCase('de');
  const shown = q ? sorted.filter((p) => p.name.toLocaleLowerCase('de').includes(q)) : sorted;

  return (
    <Page
      title="Geburtstage"
      actions={
        <IconButton label="Person hinzufügen" onClick={() => navigate('/birthdays/new')}>
          <Plus size={26} />
        </IconButton>
      }
      sticky={
        people && people.length > 0 ? (
          <div className="px-4 pb-3">
            <label className="flex h-12 items-center gap-2 rounded-xl bg-zinc-900 px-3 focus-within:ring-2 focus-within:ring-accent">
              <Search size={18} className="shrink-0 text-zinc-500" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Name suchen"
                aria-label="Name suchen"
                className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-zinc-500"
              />
              {query && (
                <button type="button" aria-label="Suche leeren" onClick={() => setQuery('')} className="flex size-9 items-center justify-center text-zinc-400">
                  <X size={18} />
                </button>
              )}
            </label>
          </div>
        ) : undefined
      }
    >
      {people && people.length === 0 && (
        <EmptyState
          icon={<Cake size={48} />}
          title="Noch keine Geburtstage"
          text="Trag die Geburtstage deiner Liebsten ein. Anstehende erscheinen in „Heute“."
          action={<PrimaryButton onClick={() => navigate('/birthdays/new')}>Person hinzufügen</PrimaryButton>}
        />
      )}
      {people && people.length > 0 && shown.length === 0 && <p className="px-1 py-6 text-center text-zinc-400">Niemand gefunden.</p>}
      <ul className="space-y-2">
        {shown.map((p) => {
          const soon = p.next.daysUntil <= 7;
          return (
            <li key={p.id}>
              <Link to={`/birthdays/${p.id}`} className="flex min-h-16 items-center gap-3 rounded-2xl bg-zinc-900 py-2 pr-3 pl-3 active:bg-zinc-800">
                <Avatar name={p.name} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{p.name}</span>
                  <span className="block truncate text-sm text-zinc-400">
                    {birthdayLabel({ day: p.day, month: p.month })}
                    {p.next.age !== undefined && ` · wird ${p.next.age}`}
                  </span>
                </span>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-sm font-semibold ${
                    p.next.daysUntil === 0 ? 'bg-accent text-white' : soon ? 'bg-accent/20 text-indigo-200' : 'text-zinc-400'
                  }`}
                >
                  {p.next.daysUntil === 0 ? '🎂 heute' : whenLabel(p.next.daysUntil)}
                </span>
                <ChevronRight size={20} className="shrink-0 text-zinc-600" />
              </Link>
            </li>
          );
        })}
      </ul>
    </Page>
  );
}
