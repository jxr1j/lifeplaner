import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronRight } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { db } from '../../db/db';
import type { DayKey } from '../../db/types';
import { sortByNextBirthday, upcomingText } from '../../domain/birthdays';

/** Birthdays in the next 7 days, above the day view; a tap opens the person. */
export function BirthdayCards({ today }: { today: DayKey }) {
  const people = useLiveQuery(() => db.people.toArray(), []);
  const upcoming = useMemo(() => sortByNextBirthday(people ?? [], today).filter((p) => p.next.daysUntil <= 7), [people, today]);
  if (upcoming.length === 0) return null;
  return (
    <ul className="mb-2 space-y-2" aria-label="Anstehende Geburtstage">
      {upcoming.map((p) => (
        <li key={p.id}>
          <Link
            to={`/birthdays/${p.id}`}
            className={`flex min-h-14 items-center gap-3 rounded-2xl px-4 py-2 active:opacity-80 ${
              p.next.daysUntil === 0 ? 'bg-accent/25 ring-1 ring-accent/50' : 'bg-zinc-900'
            }`}
          >
            <span className="text-2xl" aria-hidden>
              🎂
            </span>
            <span className="min-w-0 flex-1 font-semibold">{upcomingText(p.name, p.next)}</span>
            <ChevronRight size={20} className="shrink-0 text-zinc-500" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
