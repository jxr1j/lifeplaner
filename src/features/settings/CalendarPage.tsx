import { useLiveQuery } from 'dexie-react-hooks';
import { Cake, Repeat } from 'lucide-react';
import type { ReactNode } from 'react';
import { Page, SectionTitle } from '../../components/Page';
import { Toggle } from '../../components/Toggle';
import { Label, NumberField, PrimaryButton, SecondaryButton, inputClass } from '../../components/fields';
import { db } from '../../db/db';
import { updateSettings, useSettings } from '../../db/settings';
import { plural } from '../../lib/format';
import { exportAllBirthdaysIcs, exportHabitReminderIcs } from '../calendar/icsActions';

const isTime = (v: string) => /^\d{2}:\d{2}$/.test(v);

export default function CalendarPage() {
  const s = useSettings();
  const people = useLiveQuery(() => db.people.count(), [], 0);

  const alarms = [s.birthdayAlarmOnDay && `am Tag um ${s.birthdayAlarmTime}`, s.birthdayAlarmDaysBefore > 0 && `${plural(s.birthdayAlarmDaysBefore, 'Tag', 'Tage')} vorher um ${s.birthdayAlarmTime}`].filter(Boolean);

  return (
    <Page title="Kalender-Erinnerungen" back>
      <p className="px-1 text-zinc-400">
        Die App kann selbst keine Mitteilungen schicken. Stattdessen legst du Termine mit Wecker in deinem Kalender an – einmal importiert, erinnert dich der Kalender jedes Jahr bzw. jeden Tag.
      </p>

      <SectionTitle>Geburtstage</SectionTitle>
      <div className="space-y-4 rounded-2xl bg-zinc-900 p-4">
        <label className="block">
          <Label>Erinnerung um</Label>
          <input
            type="time"
            aria-label="Uhrzeit Geburtstags-Erinnerung"
            value={s.birthdayAlarmTime}
            onChange={(e) => isTime(e.target.value) && void updateSettings({ birthdayAlarmTime: e.target.value })}
            className={`${inputClass} w-36!`}
          />
        </label>
        <div className="flex min-h-12 items-center justify-between gap-3">
          <span>Am Geburtstag selbst</span>
          <Toggle label="Am Geburtstag selbst erinnern" checked={s.birthdayAlarmOnDay} onChange={(v) => void updateSettings({ birthdayAlarmOnDay: v })} />
        </div>
        <div>
          <Label hint="0 = aus">Zusätzlich vorher</Label>
          <div className="flex items-center gap-2">
            <div className="w-24 shrink-0">
              <NumberField
                ariaLabel="Tage vorher erinnern"
                value={s.birthdayAlarmDaysBefore}
                max={60}
                onChange={(v) => v !== null && void updateSettings({ birthdayAlarmDaysBefore: v })}
              />
            </div>
            <span className="text-zinc-400">Tage vorher</span>
          </div>
        </div>
        <p className="text-sm text-zinc-500">{alarms.length ? `Wecker: ${alarms.join(' und ')}.` : 'Ohne Wecker – nur der Termin.'}</p>
        <PrimaryButton className="w-full" disabled={people === 0} onClick={() => void exportAllBirthdaysIcs()}>
          <Cake size={20} /> {people === 0 ? 'Noch keine Geburtstage' : `${plural(people, 'Geburtstag', 'Geburtstage')} exportieren`}
        </PrimaryButton>
        <p className="text-sm text-zinc-500">Einzelne Personen exportierst du auf ihrer Seite mit «In Kalender».</p>
      </div>

      <SectionTitle>Gewohnheiten</SectionTitle>
      <div className="space-y-4 rounded-2xl bg-zinc-900 p-4">
        <label className="block">
          <Label>Tägliche Erinnerung um</Label>
          <input
            type="time"
            aria-label="Uhrzeit Gewohnheits-Erinnerung"
            value={s.habitReminderTime}
            onChange={(e) => isTime(e.target.value) && void updateSettings({ habitReminderTime: e.target.value })}
            className={`${inputClass} w-36!`}
          />
        </label>
        <p className="text-sm text-zinc-500">Ein täglicher Termin «Gewohnheiten abhaken» mit Wecker und Link zur App.</p>
        <SecondaryButton className="w-full" onClick={() => void exportHabitReminderIcs()}>
          <Repeat size={20} /> Erinnerung exportieren
        </SecondaryButton>
      </div>

      <SectionTitle>So kommt die Datei in den Kalender</SectionTitle>
      <div className="space-y-5 rounded-2xl bg-zinc-900 p-4">
        <Guide title="iPhone">
          <li>Auf «exportieren» tippen und im Teilen-Menü «In Dateien sichern» wählen.</li>
          <li>Die Dateien-App öffnen und die .ics-Datei antippen.</li>
          <li>«Alle hinzufügen» tippen und den Kalender wählen. Die Wecker werden übernommen.</li>
        </Guide>
        <Guide title="Android">
          <li>Auf «exportieren» tippen und die Datei an die Kalender-App teilen oder in «Downloads» speichern.</li>
          <li>Die Datei öffnen und mit der Kalender-App importieren (z. B. Samsung Kalender).</li>
          <li>
            Google Kalender importiert .ics-Dateien nur im Browser: calendar.google.com › Einstellungen › Importieren und exportieren. Dabei übernimmt Google
            die Wecker nicht, es gelten die Standard-Benachrichtigungen des Kalenders.
          </li>
        </Guide>
        <p className="text-sm text-zinc-500">
          Wecker geändert oder Personen ergänzt? Einfach neu exportieren. Die Termine haben feste IDs, darum ersetzen die meisten Kalender die alten Einträge.
          Erscheinen sie trotzdem doppelt, die alten löschen.
        </p>
      </div>
    </Page>
  );
}

function Guide({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="mb-2 font-semibold text-zinc-200">{title}</h3>
      <ol className="list-decimal space-y-1.5 pl-5 text-zinc-400 marker:text-zinc-500">{children}</ol>
    </div>
  );
}
