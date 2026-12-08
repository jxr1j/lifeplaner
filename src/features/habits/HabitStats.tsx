import { useMemo, useState } from 'react';
import { BarSeries, LineSeries, type ChartPoint } from '../../components/charts';
import { SectionTitle } from '../../components/Page';
import { Segmented } from '../../components/Segmented';
import type { DayKey, Habit, Pause, Relapse } from '../../db/types';
import { formatValue, habitColor, isScheduled, isWeekly } from '../../domain/habits';
import { quitStats } from '../../domain/quit';
import { heatLevel, monthlyRates, weeklyRates, weeklySums, weeklyTarget } from '../../domain/stats';
import { completionRate, computeStreak, monthBounds, weekRate } from '../../domain/streaks';
import type { HabitContext } from '../../hooks/useHabitData';
import { addDays, dayKey, dayStart, parseDayKey, weekStart } from '../../lib/days';
import { formatDuration, formatNumber, formatShortDay } from '../../lib/format';
import { Heatmap, type CellState } from './Heatmap';
import { PauseEditor } from './PauseEditor';
import { RelapseList } from './RelapseList';

function Tile({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="rounded-2xl bg-zinc-900 p-4">
      <p className="text-sm text-zinc-400">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">
        {value}
        {unit && <span className="ml-1 text-base font-normal text-zinc-400">{unit}</span>}
      </p>
    </div>
  );
}

/** "3,5k", "14k", "750" – keeps the y axis narrow */
const compactAxis = (v: number) => (Math.abs(v) >= 1000 ? `${formatNumber(v / 1000, 1)}k` : formatNumber(v, 1));
const pct = (r: number | null) => (r === null ? '–' : `${Math.round(r * 100)}`);
const days = (n: number) => (n === 1 ? 'Tag' : 'Tage');
const weeks = (n: number) => (n === 1 ? 'Woche' : 'Wochen');

export default function HabitStats({ habit, ctx, relapses, pauses }: { habit: Habit; ctx: HabitContext; relapses: Relapse[]; pauses: Pause[] }) {
  const today = dayKey();
  const color = habitColor(habit);
  const [year, setYear] = useState(Number(today.slice(0, 4)));
  const minYear = Number((relapses.map((r) => r.date).concat(habit.startDate).sort()[0] ?? today).slice(0, 4));
  const relapseSet = useMemo(() => new Set(relapses.map((r) => r.date)), [relapses]);

  const describeValue = (d: DayKey): string => {
    if (habit.kind === 'quit') return relapseSet.has(d) ? 'Rückfall' : d < habit.startDate ? 'vor dem Beginn' : 'ohne Rückfall';
    if (d < habit.startDate) return 'vor dem Beginn';
    const v = ctx.values.get(d) ?? 0;
    const paused = ctx.isPaused(d) ? ' (pausiert)' : '';
    if (!isScheduled(habit, d) && v === 0) return 'nicht fällig';
    if (habit.kind === 'check') return (v > 0 ? 'erledigt' : 'nicht erledigt') + paused;
    return (v > 0 ? formatValue(habit, v) : 'kein Eintrag') + paused;
  };

  const cell = (d: DayKey): CellState => {
    if (habit.kind === 'quit') {
      if (relapseSet.has(d)) return { kind: 'relapse' };
      return d < habit.startDate ? { kind: 'outside' } : { kind: 'level', level: 2 };
    }
    if (d < habit.startDate) return { kind: 'outside' };
    const v = ctx.values.get(d) ?? 0;
    if (v === 0 && ctx.isPaused(d)) return { kind: 'paused' };
    if (v === 0 && !isScheduled(habit, d)) return { kind: 'off' };
    return { kind: 'level', level: heatLevel(habit, v) };
  };

  const heatmap = (
    <>
      <SectionTitle>Kalender</SectionTitle>
      <div className="rounded-2xl bg-zinc-900 p-3">
        <Heatmap year={year} onYear={setYear} minYear={minYear} today={today} color={color} cell={cell} describe={describeValue} />
      </div>
    </>
  );

  if (habit.kind === 'quit') {
    const q = quitStats(habit, relapses.map((r) => r.date), today);
    const last30 = relapses.filter((r) => r.date > addDays(today, -30) && r.date <= today).length;
    return (
      <>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <Tile label="Seit dem letzten Rückfall" value={formatNumber(q.days)} unit={days(q.days)} />
          <Tile label="Längste Serie" value={formatNumber(q.longest)} unit={days(q.longest)} />
          <Tile label="Rückfälle gesamt" value={formatNumber(q.relapses)} />
          <Tile label="Letzte 30 Tage" value={formatNumber(last30)} unit={last30 === 1 ? 'Rückfall' : 'Rückfälle'} />
        </div>
        {heatmap}
        <RelapseChart relapses={relapses} today={today} />
        <SectionTitle>Rückfälle</SectionTitle>
        <RelapseList habitId={habit.id} relapses={relapses} />
      </>
    );
  }

  const streak = computeStreak(habit, ctx.values, ctx.isPaused, today);
  const unit = streak.unit === 'weeks' ? weeks : days;
  const weekly = isWeekly(habit.frequency);
  // weekly goals: progress of the running week and fulfilled weeks so far
  const week = weekly
    ? weekRate(habit, weekStart(today), ctx.values, ctx.isPaused, today)
    : completionRate(habit, ctx.values, ctx.isPaused, weekStart(today), addDays(weekStart(today), 6), today);
  const { from, to } = monthBounds(today);
  const month = weekly
    ? completionRate(habit, ctx.values, ctx.isPaused, weekStart(habit.startDate), today, today)
    : completionRate(habit, ctx.values, ctx.isPaused, from, to, today);
  const globalPauses = pauses.filter((p) => p.habitId === null).length;

  return (
    <>
      <div className="mt-5 grid grid-cols-2 gap-2">
        <Tile label="Aktuelle Serie" value={formatNumber(streak.current)} unit={unit(streak.current)} />
        <Tile label="Längste Serie" value={formatNumber(streak.longest)} unit={unit(streak.longest)} />
        <Tile label={weekly ? 'Wochenziel erreicht' : 'Quote diese Woche'} value={pct(week.rate)} unit={week.rate === null ? undefined : '%'} />
        {weekly ? (
          <Tile label="Erfüllte Wochen" value={formatNumber(month.done)} unit={`von ${formatNumber(month.total)}`} />
        ) : (
          <Tile label="Quote diesen Monat" value={pct(month.rate)} unit={month.rate === null ? undefined : '%'} />
        )}
      </div>
      {heatmap}
      <RateChart habit={habit} ctx={ctx} today={today} color={color} />
      {habit.kind === 'time' && <TimeChart habit={habit} ctx={ctx} today={today} color={color} />}
      {habit.kind === 'number' && <NumberChart habit={habit} ctx={ctx} today={today} color={color} />}
      <SectionTitle>Pausen</SectionTitle>
      <PauseEditor habitId={habit.id} pauses={pauses} />
      {globalPauses > 0 && (
        <p className="mt-2 px-1 text-sm text-zinc-500">
          Dazu {globalPauses === 1 ? 'gilt 1 Pause' : `gelten ${globalPauses} Pausen`} für alle Gewohnheiten (Einstellungen).
        </p>
      )}
    </>
  );
}

type ChartProps = { habit: Habit; ctx: HabitContext; today: DayKey; color: string };

function RateChart({ habit, ctx, today, color }: ChartProps) {
  const [mode, setMode] = useState<'weeks' | 'months'>('weeks');
  const data: ChartPoint[] = useMemo(() => {
    const rates = mode === 'weeks' ? weeklyRates(habit, ctx.values, ctx.isPaused, today) : monthlyRates(habit, ctx.values, ctx.isPaused, today);
    return rates.map((p) => ({
      x: p.key,
      value: p.rate.rate === null ? 0 : Math.round(p.rate.rate * 100),
      label: (mode === 'weeks' ? `Woche ab ${formatShortDay(p.key, today)}` : `${p.label} ${p.key.slice(0, 4)}`) + (p.rate.rate === null ? ' (nichts gezählt)' : ''),
    }));
  }, [mode, habit, ctx, today]);
  const labels = new Map(data.map((d) => [d.x, d.label]));
  return (
    <>
      <SectionTitle>Erfüllungsquote</SectionTitle>
      <div className="rounded-2xl bg-zinc-900 p-3">
        <Segmented
          label="Zeitraum"
          value={mode}
          onChange={setMode}
          options={[
            { id: 'weeks', label: 'Pro Woche' },
            { id: 'months', label: 'Pro Monat' },
          ]}
        />
        <div className="mt-3">
          <BarSeries
            data={data}
            color={color}
            max={100}
            ariaLabel={`Erfüllungsquote ${mode === 'weeks' ? 'pro Woche' : 'pro Monat'}: ${data.map((d) => `${d.label} ${d.value} %`).join(', ')}`}
            formatTick={(x) => {
              const key = String(x);
              if (mode === 'months') return (labels.get(key) ?? '').split(' ')[0];
              const { day, month } = parseDayKey(key);
              return `${day}.${month}.`;
            }}
            formatValue={(v) => `${v} %`}
            formatAxis={(v) => `${v}%`}
          />
        </div>
      </div>
    </>
  );
}

function TimeChart({ habit, ctx, today, color }: ChartProps) {
  const sums = weeklySums(habit, ctx.values, today);
  const target = weeklyTarget(habit);
  const data: ChartPoint[] = sums.map((s) => ({ x: s.monday, value: Math.round((s.value / 3600) * 100) / 100, label: `Woche ab ${formatShortDay(s.monday, today)}` }));
  const total = [...ctx.values.values()].reduce((a, b) => a + b, 0);
  return (
    <>
      <SectionTitle>Stunden pro Woche</SectionTitle>
      <div className="rounded-2xl bg-zinc-900 p-3">
        <BarSeries
          data={data}
          color={color}
          target={target !== undefined ? target / 3600 : undefined}
          ariaLabel={`Stunden pro Woche: ${data.map((d) => `${d.label} ${formatDuration(d.value * 3600)}`).join(', ')}`}
          formatTick={(x) => {
            const { day, month } = parseDayKey(String(x));
            return `${day}.${month}.`;
          }}
          formatValue={(v) => formatDuration(v * 3600)}
          formatAxis={(v) => `${formatNumber(v, 1)} h`}
        />
        <p className="mt-2 px-1 text-sm text-zinc-400">
          Insgesamt <span className="font-semibold text-zinc-200">{formatDuration(total)}</span>
          {target !== undefined && <> · Ziel {formatDuration(target)} pro Woche</>}
        </p>
      </div>
    </>
  );
}

function NumberChart({ habit, ctx, today, color }: ChartProps) {
  const [range, setRange] = useState<'30' | '90' | '365'>('30');
  const unit = habit.unit ? ` ${habit.unit}` : '';
  if (habit.frequency.type === 'weeklySum') {
    const data: ChartPoint[] = weeklySums(habit, ctx.values, today).map((s) => ({ x: s.monday, value: s.value, label: `Woche ab ${formatShortDay(s.monday, today)}` }));
    return (
      <>
        <SectionTitle>Summe pro Woche</SectionTitle>
        <div className="rounded-2xl bg-zinc-900 p-3">
          <BarSeries
            data={data}
            color={color}
            target={habit.target}
            ariaLabel={`Summe pro Woche: ${data.map((d) => `${d.label} ${formatNumber(d.value, 2)}${unit}`).join(', ')}`}
            formatTick={(x) => {
              const { day, month } = parseDayKey(String(x));
              return `${day}.${month}.`;
            }}
            formatValue={(v) => `${formatNumber(v, 2)}${unit}`}
            formatAxis={compactAxis}
          />
        </div>
      </>
    );
  }
  const fromDay = addDays(today, -Number(range) + 1);
  const data = [...ctx.values.entries()]
    .filter(([d]) => d >= fromDay && d <= today)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([d, v]) => ({ x: dayStart(d), value: v, label: formatShortDay(d, today) }));
  return (
    <>
      <SectionTitle>Verlauf</SectionTitle>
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
        <div className="mt-3">
          {data.length === 0 ? (
            <p className="py-10 text-center text-zinc-500">Keine Einträge in diesem Zeitraum.</p>
          ) : (
            <LineSeries
              data={data}
              color={color}
              target={habit.target}
              ariaLabel={`Verlauf: ${data.map((d) => `${d.label} ${formatNumber(d.value, 2)}${unit}`).join(', ')}`}
              formatTick={(x) => {
                const d = new Date(x);
                return `${d.getDate()}.${d.getMonth() + 1}.`;
              }}
              formatValue={(v) => `${formatNumber(v, 2)}${unit}`}
              formatAxis={compactAxis}
            />
          )}
        </div>
      </div>
    </>
  );
}

function RelapseChart({ relapses, today }: { relapses: Relapse[]; today: DayKey }) {
  if (relapses.length === 0) return null;
  const { year, month } = parseDayKey(today);
  const MONTHS = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  const data: ChartPoint[] = [];
  for (let i = 11; i >= 0; i--) {
    const m0 = month - 1 - i;
    const y = year + Math.floor(m0 / 12);
    const m = ((m0 % 12) + 12) % 12;
    const prefix = `${y}-${String(m + 1).padStart(2, '0')}`;
    data.push({ x: prefix, value: relapses.filter((r) => r.date.startsWith(prefix)).length, label: `${MONTHS[m]} ${y}` });
  }
  return (
    <>
      <SectionTitle>Rückfälle pro Monat</SectionTitle>
      <div className="rounded-2xl bg-zinc-900 p-3">
        <BarSeries
          data={data}
          color="#a1a1aa"
          height={160}
          ariaLabel={`Rückfälle pro Monat: ${data.map((d) => `${d.label} ${d.value}`).join(', ')}`}
          formatTick={(x) => MONTHS[Number(String(x).slice(5, 7)) - 1]}
          formatValue={(v) => (v === 1 ? '1 Rückfall' : `${v} Rückfälle`)}
          formatAxis={(v) => String(v)}
        />
      </div>
    </>
  );
}
