const COLORS = ['#6366f1', '#0ea5e9', '#14b8a6', '#f59e0b', '#ec4899', '#a855f7', '#22c55e', '#f97316'];

/** Initials in a circle; the colour is derived from the name so it stays stable. */
export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toLocaleUpperCase('de') ?? '')
    .join('');
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const color = COLORS[h % COLORS.length];
  return (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center rounded-full font-semibold"
      style={{ width: size, height: size, background: `${color}33`, color: '#f4f4f5', fontSize: size * 0.38, boxShadow: `inset 0 0 0 1.5px ${color}88` }}
    >
      {initials || '?'}
    </span>
  );
}
