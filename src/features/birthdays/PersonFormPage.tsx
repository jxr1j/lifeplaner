import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { Label, NumberField, PrimaryButton, TextField, inputClass } from '../../components/fields';
import { Page } from '../../components/Page';
import { db } from '../../db/db';
import type { Person } from '../../db/types';
import { isValidBirthday, MONTH_NAMES } from '../../domain/birthdays';
import { useBack } from '../../hooks/useBack';
import { createPerson, updatePerson } from '../../stores/peopleStore';

export default function PersonFormPage() {
  const { id } = useParams();
  const { key } = useLocation();
  const existing = useLiveQuery(() => (id ? db.people.get(id) : undefined), [id]);
  if (id && existing === undefined) return null;
  return <PersonForm key={existing?.id ?? key} person={existing} />;
}

function PersonForm({ person }: { person?: Person }) {
  const navigate = useNavigate();
  const back = useBack(person ? `/birthdays/${person.id}` : '/birthdays');
  const [name, setName] = useState(person?.name ?? '');
  const [day, setDay] = useState(person?.day ?? 0);
  const [month, setMonth] = useState(person?.month ?? 0);
  const [year, setYear] = useState<number | null>(person?.year ?? null);
  const [phone, setPhone] = useState(person?.phone ?? '');
  const [touched, setTouched] = useState(false);

  const errors: string[] = [];
  if (!name.trim()) errors.push('Name fehlt');
  if (!day || !month) errors.push('Tag und Monat fehlen');
  else if (!isValidBirthday(day, month, year ?? undefined)) errors.push('Dieses Datum gibt es nicht');
  if (year !== null && (year < 1900 || year > new Date().getFullYear())) errors.push('Jahrgang prüfen');

  const save = async () => {
    setTouched(true);
    if (errors.length) return;
    const input = { name, day, month, year: year ?? undefined, phone };
    if (person) {
      await updatePerson(person.id, input);
      back();
    } else {
      const id = await createPerson(input);
      navigate(`/birthdays/${id}`, { replace: true });
    }
  };

  return (
    <Page title={person ? 'Person bearbeiten' : 'Neuer Geburtstag'} back>
      <form
        className="space-y-5 pt-2"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Lisa" autoFocus={!person} maxLength={60} autoComplete="off" />
        <div>
          <Label hint="Jahrgang optional">Geburtstag</Label>
          <div className="grid grid-cols-[5rem_1fr_6rem] gap-2">
            <select aria-label="Tag" value={day} onChange={(e) => setDay(Number(e.target.value))} className={inputClass}>
              <option value={0}>Tag</option>
              {Array.from({ length: 31 }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  {i + 1}.
                </option>
              ))}
            </select>
            <select aria-label="Monat" value={month} onChange={(e) => setMonth(Number(e.target.value))} className={inputClass}>
              <option value={0}>Monat</option>
              {MONTH_NAMES.map((m, i) => (
                <option key={m} value={i + 1}>
                  {m}
                </option>
              ))}
            </select>
            <NumberField ariaLabel="Jahrgang" value={year} onChange={setYear} placeholder="Jahr" max={2100} className="text-base font-normal" />
          </div>
          {day === 29 && month === 2 && <p className="mt-1.5 px-1 text-sm text-zinc-500">In Nicht-Schaltjahren erscheint der Geburtstag am 28. Februar.</p>}
        </div>
        <TextField
          label="Telefon"
          hint="optional, für WhatsApp/SMS"
          type="tel"
          inputMode="tel"
          autoComplete="off"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="079 123 45 67"
          maxLength={30}
        />
        {touched && errors.length > 0 && <p className="px-1 text-sm text-red-400">{errors.join(' · ')}</p>}
        <PrimaryButton type="submit" className="w-full">
          {person ? 'Speichern' : 'Hinzufügen'}
        </PrimaryButton>
      </form>
    </Page>
  );
}
