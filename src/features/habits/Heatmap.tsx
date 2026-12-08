import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { DayKey } from '../../db/types';
import { addDays, makeDayKey, weekStart } from '../../lib/days';
import { formatLongDay } from '../../lib/format';

/** 0 = nothing, 1–4 = intensity; special states are drawn without the habit colour. */
export type CellState = { kind: 'level'; level: 0 | 1 | 2 | 3 | 4 } | { kind: 'paused' } | { kind: 'off' } | { kind: 'outside' } | { kind: 'relapse' };

const CELL = 12;
const GAP = 3;
const OPACITY = [0, 0.3, 0.5, 0.75, 1];
const MONTHS = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

/**
 * Year calendar (weeks as columns, Monday on top). Sequential: one hue, more = brighter.
 * Tapping a cell shows its day and value below the grid.
 */
export function Heatmap({
  year,
  onYear,
  minYear,
  today,
  color,
  cell,
  describe,
}: {
  year: number;
  onYear: (y: number) => void;
  minYear: number;
  today: DayKey;
  color: string;
  cell: (d: DayKey) => CellState;
  describe: (d: DayKey) => string;
}) {
  const [picked, setPicked] = useState<DayKey | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  const weeks = useMemo(() => {
    const first = weekStart(makeDayKey(year, 1, 1));
    const last = makeDayKey(year, 12, 31);
    const out: DayKey[][] = [];
    for (let m = first; m <= last; m = addDays(m, 7)) out.push(Array.from({ length: 7 }, (_, i) => addDays(m, i)));
    return out;
  }, [year]);

  // start scrolled to the current month
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const idx = weeks.findIndex((w) => w.includes(today));
    el.scrollLeft = idx < 0 ? (year < Number(today.slice(0, 4)) ? el.scrollWidth : 0) : Math.max(0, idx * (CELL + GAP) - el.clientWidth + 4 * (CELL + GAP));
    setPicked(null);
  }, [weeks, today, year]);

  const width = weeks.length * (CELL + GAP);
  const fill = (s: CellState): { fill: string; opacity?: number; stroke?: string } => {
    switch (s.kind) {
      case 'level':
        return s.level === 0 ? { fill: '#27272a' } : { fill: color, opacity: OPACITY[s.level] };
      case 'paused':
        return { fill: '#18181b', stroke: '#52525b' };
      case 'relapse':
        return { fill: '#ef4444' };
      case 'off':
        return { fill: '#1f1f22' };
      case 'outside':
        return { fill: 'transparent' };
    }
  };

  const thisYear = Number(today.slice(0, 4));
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <button type="button" aria-label="Vorheriges Jahr" disabled={year <= minYear} onClick={() => onYear(year - 1)} className="flex size-11 items-center justify-center rounded-full text-zinc-300 active:bg-zinc-800 disabled:opacity-30">
          <ChevronLeft size={22} />
        </button>
        <span className="font-semibold tabular-nums">{year}</span>
        <button type="button" aria-label="Nächstes Jahr" disabled={year >= thisYear} onClick={() => onYear(year + 1)} className="flex size-11 items-center justify-center rounded-full text-zinc-300 active:bg-zinc-800 disabled:opacity-30">
          <ChevronRight size={22} />
        </button>
      </div>
      <div className="flex">
        <div className="mr-1.5 flex shrink-0 flex-col pt-4 text-[10px] leading-none text-zinc-500" style={{ gap: GAP }} aria-hidden>
          {['Mo', '', 'Mi', '', 'Fr', '', 'So'].map((l, i) => (
            <span key={i} style={{ height: CELL }} className="flex items-center">
              {l}
            </span>
          ))}
        </div>
        <div ref={scroller} className="scrollbar-none overflow-x-auto">
          <svg width={width} height={16 + 7 * (CELL + GAP)} role="grid" aria-label={`Kalender ${year}`}>
            {weeks.map((w, wi) => {
              const firstOfMonth = w.find((d) => d.endsWith('-01') && d.startsWith(String(year)));
              return firstOfMonth ? (
                <text key={`m${wi}`} x={wi * (CELL + GAP)} y={10} fill="#a1a1aa" fontSize={10}>
                  {MONTHS[Number(firstOfMonth.slice(5, 7)) - 1]}
                </text>
              ) : null;
            })}
            {weeks.map((w, wi) =>
              w.map((d, di) => {
                if (!d.startsWith(String(year))) return null;
                const s = d > today ? ({ kind: 'outside' } as CellState) : cell(d);
                const f = fill(s);
                return (
                  <rect
                    key={d}
                    x={wi * (CELL + GAP)}
                    y={16 + di * (CELL + GAP)}
                    width={CELL}
                    height={CELL}
                    rx={3}
                    fill={f.fill}
                    fillOpacity={f.opacity ?? 1}
                    stroke={picked === d ? '#fafafa' : f.stroke}
                    strokeWidth={picked === d ? 2 : 1}
                    strokeDasharray={s.kind === 'paused' ? '2 2' : undefined}
                    onClick={() => setPicked(d <= today ? d : null)}
                  />
                );
              }),
            )}
          </svg>
        </div>
      </div>
      <div className="mt-2 flex min-h-6 items-center justify-between gap-2 text-xs text-zinc-400">
        <span aria-live="polite">{picked ? `${formatLongDay(picked, today)}: ${describe(picked)}` : 'Tag antippen für Details'}</span>
        <span className="flex shrink-0 items-center gap-1" aria-hidden>
          weniger
          {OPACITY.map((o, i) => (
            <span key={i} className="inline-block size-2.5 rounded-sm" style={{ background: i === 0 ? '#27272a' : color, opacity: i === 0 ? 1 : o }} />
          ))}
          mehr
        </span>
      </div>
    </div>
  );
}
