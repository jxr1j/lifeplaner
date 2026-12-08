import { showToast } from '../../components/Toast';
import { db } from '../../db/db';
import { getSettings } from '../../db/settings';
import type { Person } from '../../db/types';
import { birthdaysIcs, habitReminderIcs, icsFileName, type BirthdayIcsOptions } from '../../domain/ics';
import { saveFile, type SaveResult } from '../../lib/files';

async function birthdayOptions(): Promise<BirthdayIcsOptions> {
  const s = await getSettings();
  return { alarmTime: s.birthdayAlarmTime, alarmOnDay: s.birthdayAlarmOnDay, daysBefore: s.birthdayAlarmDaysBefore };
}

function report(result: SaveResult): void {
  if (result === 'downloaded') showToast('Datei geladen – öffne sie, um sie in den Kalender zu übernehmen.', undefined, 6000);
}

export async function exportPersonIcs(person: Person): Promise<void> {
  report(await saveFile(icsFileName(person.name), birthdaysIcs([person], await birthdayOptions()), 'text/calendar'));
}

export async function exportAllBirthdaysIcs(): Promise<void> {
  const people = await db.people.toArray();
  if (people.length === 0) {
    showToast('Noch keine Geburtstage erfasst');
    return;
  }
  report(await saveFile('geburtstage.ics', birthdaysIcs(people, await birthdayOptions()), 'text/calendar'));
}

export async function exportHabitReminderIcs(): Promise<void> {
  const s = await getSettings();
  const url = new URL(import.meta.env.BASE_URL, window.location.origin).href;
  report(await saveFile('gewohnheiten-erinnerung.ics', habitReminderIcs(s.habitReminderTime, url), 'text/calendar'));
}
