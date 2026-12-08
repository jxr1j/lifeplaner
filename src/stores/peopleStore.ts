import { db, newId, type LifeDB } from '../db/db';
import type { GiftIdea, Person } from '../db/types';

export type PersonInput = Pick<Person, 'name' | 'day' | 'month' | 'year' | 'phone'>;

function clean(input: PersonInput): PersonInput {
  return { name: input.name.trim(), day: input.day, month: input.month, year: input.year || undefined, phone: input.phone?.trim() || undefined };
}

export async function createPerson(input: PersonInput, database: LifeDB = db): Promise<string> {
  const id = newId();
  await database.people.add({ ...clean(input), id, gifts: [], createdAt: Date.now() });
  return id;
}

export async function updatePerson(id: string, input: PersonInput, database: LifeDB = db): Promise<void> {
  await database.people.where('id').equals(id).modify((p) => {
    Object.assign(p, clean(input));
    if (!p.year) delete p.year;
    if (!p.phone) delete p.phone;
  });
}

export async function deletePerson(id: string, database: LifeDB = db): Promise<Person | undefined> {
  const p = await database.people.get(id);
  await database.people.delete(id);
  return p;
}

async function updateGifts(personId: string, fn: (gifts: GiftIdea[]) => GiftIdea[], database: LifeDB): Promise<void> {
  await database.people.where('id').equals(personId).modify((p) => {
    p.gifts = fn(p.gifts ?? []);
  });
}

export async function addGift(personId: string, text: string, database: LifeDB = db): Promise<void> {
  const t = text.trim();
  if (!t) return;
  await updateGifts(personId, (g) => [...g, { id: newId(), text: t, done: false }], database);
}

export async function toggleGift(personId: string, giftId: string, database: LifeDB = db): Promise<void> {
  await updateGifts(personId, (g) => g.map((x) => (x.id === giftId ? { ...x, done: !x.done } : x)), database);
}

export async function deleteGift(personId: string, giftId: string, database: LifeDB = db): Promise<void> {
  await updateGifts(personId, (g) => g.filter((x) => x.id !== giftId), database);
}
