import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { LineSeries } from '../../components/charts';
import { SectionTitle } from '../../components/Page';
import { Segmented } from '../../components/Segmented';
import { db } from '../../db/db';
import { addDays, dayKey, dayStart } from '../../lib/days';
import { formatNumber, formatShortDay } from '../../lib/format';
import { MOODS } from '../today/DayFooter';

const MOOD_COLOR = '#818cf8'; // indigo-400, ≥ 3:1 on the card surface

/** Mood (1–5) over the last 30 / 90 / 365 days; shown once there is any mood. */
export default function MoodCard() {
  const [range, setRange] = useState<'30' | '90' | '365'>('30');
  const today = dayKey();
  const from = addDays(today, -Number(range) + 1);
  const days = useLiveQuery(() => db.days.where('date').between(from, today, true, true).toArray(), [from, today]);
  const any = useLiveQuery(async () => (await db.days.filter((d) => !!d.mood).count()) > 0, []);
  if (!any) return null;

  const data = (days ?? [])
    .filter((d) => d.mood)
    .map((d) => {
      const m = MOODS[(d.mood ?? 3) - 1];
      return { x: dayStart(d.date), value: d.mood ?? 0, label: `${formatShortDay(d.date, today)} · ${m.emoji} ${m.label}` };
    });
  const avg = data.length ? data.reduce((a, b) => a + b.value, 0) / data.length : null;

  return (
    <section aria-label="Stimmung">
      <SectionTitle>Stimmung</SectionTitle>
      <div className="rounded-2xl bg-zinc-900 p-3">
        <Segmented
          label="Zeitraum"
          value={range}
          onChange={setRange}
          options={[
            { id: '30', label: '30 Tage' },
            { id: '90', label: '90 Tage' },
            { id: '365', label: '1 Jahr' },
          ]}
        />
        {data.length === 0 ? (
          <p className="py-10 text-center text-zinc-500">Keine Stimmung in diesem Zeitraum.</p>
        ) : (
          <div className="mt-3">
            <LineSeries
              data={data}
              color={MOOD_COLOR}
              height={170}
              domain={[1, 5]}
              ticks={[1, 2, 3, 4, 5]}
              ariaLabel={`Stimmung: ${data.map((d) => d.label).join(', ')}`}
              formatTick={(x) => {
                const d = new Date(x);
                return `${d.getDate()}.${d.getMonth() + 1}.`;
              }}
              formatValue={(v) => `${v} von 5`}
              formatAxis={(v) => MOODS[v - 1]?.emoji ?? ''}
            />
          </div>
        )}
        {avg !== null && (
          <p className="mt-2 px-1 text-sm text-zinc-400">
            Durchschnitt <span className="font-semibold text-zinc-200">{formatNumber(avg, 1)}</span> von 5 · {data.length} {data.length === 1 ? 'Tag' : 'Tage'} erfasst
          </p>
        )}
      </div>
    </section>
  );
}
