import { MessageCircle, MessageSquare } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Label } from '../../components/fields';
import { Sheet } from '../../components/Sheet';
import { useSettings } from '../../db/settings';
import type { Person } from '../../db/types';
import { fillTemplate, normalizePhone, smsUrl, whatsappUrl } from '../../domain/birthdays';

/** Prepared text (editable) and the two ways to send it. */
export function CongratsSheet({ person, age, open, onClose }: { person: Person; age?: number; open: boolean; onClose: () => void }) {
  const settings = useSettings();
  const [text, setText] = useState('');
  useEffect(() => {
    if (open) setText(fillTemplate(settings.congratsTemplate, person.name, age));
  }, [open, settings.congratsTemplate, person.name, age]);

  const phone = normalizePhone(person.phone, settings.countryCode);
  return (
    <Sheet open={open} onClose={onClose} title={`${person.name} gratulieren`}>
      <div className="space-y-4 px-2">
        <label className="block">
          <Label hint="anpassbar">Nachricht</Label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            className="w-full resize-none rounded-xl bg-zinc-800 p-3 text-base outline-none focus:ring-2 focus:ring-accent"
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <a
            href={whatsappUrl(phone, text)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#1f8f4e] px-4 font-semibold text-white active:opacity-90"
          >
            <MessageCircle size={20} /> WhatsApp
          </a>
          {phone ? (
            <a href={smsUrl(phone, text)} onClick={onClose} className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-zinc-800 px-4 font-semibold active:bg-zinc-700">
              <MessageSquare size={20} /> SMS
            </a>
          ) : (
            <span className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-zinc-800 px-4 text-sm font-semibold text-zinc-500">
              <MessageSquare size={20} /> SMS ohne Nummer nicht möglich
            </span>
          )}
        </div>
        {!phone && <p className="px-1 text-sm text-zinc-500">Ohne Telefonnummer öffnet WhatsApp die Kontaktauswahl.</p>}
      </div>
    </Sheet>
  );
}
