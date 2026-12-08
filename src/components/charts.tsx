import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

/**
 * Single-series charts on the dark card surface (zinc-900). The series colour is the habit's
 * own colour (all ≥ 3:1 against the surface); one series per chart, so no legend. Text stays in
 * the zinc text inks, the target line is a recessive grey with a "Ziel" label.
 */
const GRID = '#27272a';
const AXIS_TEXT = '#a1a1aa';
const TICK = { fill: AXIS_TEXT, fontSize: 12 };
const SURFACE = '#18181b';

export interface ChartPoint {
  x: number | string;
  value: number;
  /** tooltip title */
  label: string;
}

function ChartTooltip({ active, payload, formatValue }: { active?: boolean; payload?: { payload: ChartPoint }[]; formatValue: (v: number) => string }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm shadow-lg">
      <p className="text-zinc-400">{p.label}</p>
      <p className="font-semibold text-zinc-100">{formatValue(p.value)}</p>
    </div>
  );
}

function Target({ y }: { y?: number }) {
  if (y === undefined || y <= 0) return null;
  return (
    <ReferenceLine
      y={y}
      stroke="#71717a"
      strokeDasharray="4 4"
      strokeWidth={1}
      label={{ value: 'Ziel', position: 'insideTopRight', fill: AXIS_TEXT, fontSize: 12 }}
      ifOverflow="extendDomain"
    />
  );
}

export function BarSeries({
  data,
  color,
  formatTick,
  formatValue,
  formatAxis = formatValue,
  target,
  height = 200,
  max,
  ariaLabel,
}: {
  data: ChartPoint[];
  color: string;
  formatTick: (x: ChartPoint['x']) => string;
  formatValue: (v: number) => string;
  formatAxis?: (v: number) => string;
  target?: number;
  height?: number;
  max?: number;
  ariaLabel: string;
}) {
  return (
    <div role="img" aria-label={ariaLabel}>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 16, right: 4, bottom: 0, left: -8 }} barCategoryGap="18%">
          <CartesianGrid vertical={false} stroke={GRID} strokeWidth={1} />
          <XAxis dataKey="x" tickFormatter={formatTick} tick={TICK} tickLine={false} axisLine={{ stroke: GRID }} minTickGap={12} interval="preserveStartEnd" />
          <YAxis tickFormatter={formatAxis} tick={TICK} tickLine={false} axisLine={false} width={46} domain={[0, max ?? 'auto']} allowDecimals={false} />
          <Tooltip cursor={{ fill: 'rgba(255,255,255,0.06)', stroke: 'none' }} content={(props) => <ChartTooltip {...(props as object)} formatValue={formatValue} />} />
          <Target y={target} />
          <Bar dataKey="value" fill={color} radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function LineSeries({
  data,
  color,
  formatTick,
  formatValue,
  formatAxis = formatValue,
  target,
  domain,
  ticks,
  height = 200,
  ariaLabel,
}: {
  data: (ChartPoint & { x: number })[];
  color: string;
  formatTick: (x: number) => string;
  formatValue: (v: number) => string;
  formatAxis?: (v: number) => string;
  target?: number;
  domain?: [number, number];
  ticks?: number[];
  height?: number;
  ariaLabel: string;
}) {
  return (
    <div role="img" aria-label={ariaLabel}>
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data} margin={{ top: 16, right: 12, bottom: 0, left: -8 }}>
          <CartesianGrid vertical={false} stroke={GRID} strokeWidth={1} />
          <XAxis
            dataKey="x"
            type="number"
            scale="time"
            domain={['dataMin', 'dataMax']}
            tickFormatter={formatTick}
            tick={TICK}
            tickLine={false}
            axisLine={{ stroke: GRID }}
            minTickGap={28}
          />
          <YAxis tickFormatter={formatAxis} tick={TICK} tickLine={false} axisLine={false} width={46} domain={domain ?? [0, 'auto']} ticks={ticks} allowDecimals={false} />
          <Tooltip cursor={{ stroke: '#52525b', strokeWidth: 1 }} content={(props) => <ChartTooltip {...(props as object)} formatValue={formatValue} />} />
          <Target y={target} />
          <Line
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            dot={data.length <= 31 ? { r: 4, fill: color, stroke: SURFACE, strokeWidth: 2 } : false}
            activeDot={{ r: 6, fill: color, stroke: SURFACE, strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
