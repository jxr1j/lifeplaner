import { Archive, CalendarClock, CalendarOff, ChevronRight } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Label, ListButton, inputClass } from '../../components/fields';
import { Page, SectionTitle } from '../../components/Page';
import { updateSettings, useSettings } from '../../db/settings';
import { DEFAULT_SETTINGS } from '../../db/types';
import { fillTemplate } from '../../domain/birthdays';

const DataSection = lazy(() => import('./DataSection'));

export default function SettingsPage() {
  const navigate = useNavigate();
  const settings = useSettings();
  return (
    <Page title="Einstellungen">
      <SectionTitle>Gewohnheiten</SectionTitle>
      <div className="divide-y divide-zinc-800 overflow-hidden rounded-2xl bg-zinc-900">
        <ListButton onClick={() => navigate('/settings/pauses')} right={<ChevronRight size={20} className="text-zinc-500" />}>
          <span className="flex items-center gap-3">
            <CalendarOff size={20} className="text-zinc-400" /> Pausen (Ferien, krank)
          </span>
        </ListButton>
        <ListButton onClick={() => navigate('/habits/archive')} right={<ChevronRight size={20} className="text-zinc-500" />}>
          <span className="flex items-center gap-3">
            <Archive size={20} className="text-zinc-400" /> Archiv
          </span>
        </ListButton>
      </div>

      <SectionTitle>Erinnerungen</SectionTitle>
      <div className="overflow-hidden rounded-2xl bg-zinc-900">
        <ListButton onClick={() => navigate('/settings/calendar')} right={<ChevronRight size={20} className="text-zinc-500" />}>
          <span className="flex items-center gap-3">
            <CalendarClock size={20} className="text-zinc-400" />
            <span>
              <span className="block">Kalender-Erinnerungen</span>
              <span className="block text-sm text-zinc-500">Geburtstage und Gewohnheiten als .ics</span>
            </span>
          </span>
        </ListButton>
      </div>

      <SectionTitle>Gratulieren</SectionTitle>
      <div className="space-y-4 rounded-2xl bg-zinc-900 p-4">
        <TemplateField value={settings.congratsTemplate} />
        <label className="block">
          <Label hint="für Nummern wie 079 …">Ländervorwahl</Label>
          <div className="flex items-center gap-2">
            <span className="text-lg text-zinc-400">+</span>
            <input
              inputMode="numeric"
              aria-label="Ländervorwahl"
              value={settings.countryCode}
              onChange={(e) => void updateSettings({ countryCode: e.target.value.replace(/\D/g, '').slice(0, 4) })}
              className={`${inputClass} w-24!`}
            />
          </div>
        </label>
      </div>

      <Suspense fallback={null}>
        <DataSection />
      </Suspense>

      <p className="mt-8 text-center text-xs text-zinc-600">Lifeplaner {__APP_VERSION__} · Alle Daten bleiben auf diesem Gerät.</p>
    </Page>
  );
}

/** Saved while typing (debounced); shows a preview with example values. */
function TemplateField({ value }: { value: string }) {
  const [text, setText] = useState(value);
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    if (!dirty.current) setText(value);
  }, [value]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const save = (t: string) => {
    clearTimeout(timer.current);
    dirty.current = false;
    void updateSettings({ congratsTemplate: t.trim() ? t : DEFAULT_SETTINGS.congratsTemplate });
  };
  return (
    <div>
      <label className="block">
        <Label hint="{name} und {alter}">Textvorlage</Label>
        <textarea
          value={text}
          rows={3}
          aria-label="Textvorlage"
          onChange={(e) => {
            setText(e.target.value);
            dirty.current = true;
            clearTimeout(timer.current);
            const t = e.target.value;
            timer.current = setTimeout(() => save(t), 600);
          }}
          onBlur={() => dirty.current && save(text)}
          className="w-full resize-none rounded-xl bg-zinc-800 p-3 text-base outline-none focus:ring-2 focus:ring-accent"
        />
      </label>
      <p className="mt-1 px-1 text-sm text-zinc-500">
        Vorschau: <span className="text-zinc-300">{fillTemplate(text, 'Lisa', 30)}</span>
      </p>
      <p className="mt-1 px-1 text-xs text-zinc-500">Ist der Jahrgang unbekannt, fällt {'{alter}'} weg („zum {'{alter}'}. Geburtstag“ wird zu „zum Geburtstag“).</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {['{name}', '{alter}'].map((ph) => (
          <button
            key={ph}
            type="button"
            onClick={() => {
              const t = `${text}${text.endsWith(' ') || !text ? '' : ' '}${ph}`;
              setText(t);
              save(t);
            }}
            className="min-h-10 rounded-lg border border-zinc-700 px-3 text-sm font-semibold text-zinc-300 active:bg-zinc-800"
          >
            + {ph}
          </button>
        ))}
      </div>
    </div>
  );
}
