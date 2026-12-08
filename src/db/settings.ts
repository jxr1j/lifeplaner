import { useLiveQuery } from 'dexie-react-hooks';
import { db, type LifeDB } from './db';
import { DEFAULT_SETTINGS, type Settings } from './types';

export async function getSettings(database: LifeDB = db): Promise<Settings> {
  const entry = await database.kv.get('settings');
  return { ...DEFAULT_SETTINGS, ...(entry?.value as Partial<Settings> | undefined) };
}

export async function updateSettings(patch: Partial<Settings>, database: LifeDB = db): Promise<void> {
  await database.transaction('rw', database.kv, async () => {
    const current = await getSettings(database);
    await database.kv.put({ key: 'settings', value: { ...current, ...patch } });
  });
}

export function useSettings(): Settings {
  return useLiveQuery(() => getSettings(), [], DEFAULT_SETTINGS);
}
