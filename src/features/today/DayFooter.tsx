import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useRef, useState } from 'react';
import { SectionTitle } from '../../components/Page';
import { db } from '../../db/db';
import type { DayKey } from '../../db/types';
import { saveDay } from '../../stores/habitStore';

export const MOODS = [
  { value: 1, emoji: '😣', label: 'Sehr schlecht' },
  { value: 2, emoji: '🙁', label: 'Schlecht' },
  { value: 3, emoji: '😐', label: 'Neutral' },
  { value: 4, emoji: '🙂', label: 'Gut' },
  { value: 5, emoji: '😄', label: 'Sehr gut' },
];

/** Optional mood (1–5) and note for the day, saved while typing. */
export function DayFooter({ date }: { date: DayKey }) {
  const day = useLiveQuery(() => db.days.get(date), [date]);
  const [note, setNote] = useState('');
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (!dirty.current) setNote(day?.note ?? '');
  }, [day?.note]);

  useEffect(() => {
    dirty.current = false;
    return () => clearTimeout(timer.current);
  }, [date]);

  const flush = (text: string) => {
    clearTimeout(timer.current);
    dirty.current = false;
    void saveDay(date, { note: text });
  };

  return (
    <section aria-label="Tagesnotiz und Stimmung">
      <SectionTitle>Stimmung</SectionTitle>
      <div className="flex justify-between gap-1 rounded-2xl bg-zinc-900 p-1.5" role="radiogroup" aria-label="Stimmung">
        {MOODS.map((m) => {
          const selected = day?.mood === m.value;
          return (
            <button
              key={m.value}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={m.label}
              onClick={() => void saveDay(date, { mood: selected ? undefined : m.value })}
              className={`flex h-14 flex-1 items-center justify-center rounded-xl text-3xl transition ${
                selected ? 'bg-zinc-700 grayscale-0' : day?.mood ? 'opacity-40 grayscale' : 'active:bg-zinc-800'
              }`}
            >
              {m.emoji}
            </button>
          );
        })}
      </div>
      <SectionTitle>Notiz</SectionTitle>
      <textarea
        value={note}
        placeholder="Wie war dein Tag?"
        rows={3}
        aria-label="Tagesnotiz"
        onChange={(e) => {
          const text = e.target.value;
          setNote(text);
          dirty.current = true;
          clearTimeout(timer.current);
          timer.current = setTimeout(() => flush(text), 600);
        }}
        onBlur={() => dirty.current && flush(note)}
        className="w-full resize-none rounded-2xl bg-zinc-900 p-4 text-base text-zinc-100 outline-none placeholder:text-zinc-500 focus:ring-2 focus:ring-accent"
      />
    </section>
  );
}
