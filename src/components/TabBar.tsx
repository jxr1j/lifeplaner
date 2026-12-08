import { Cake, ListChecks, Settings, Sun, type LucideIcon } from 'lucide-react';
import { NavLink } from 'react-router';

const TABS: { to: string; label: string; icon: LucideIcon; end?: boolean }[] = [
  { to: '/', label: 'Heute', icon: Sun, end: true },
  { to: '/habits', label: 'Gewohnheiten', icon: ListChecks },
  { to: '/birthdays', label: 'Geburtstage', icon: Cake },
  { to: '/settings', label: 'Einstellungen', icon: Settings },
];

export function TabBar() {
  return (
    <nav className="pb-safe border-t border-zinc-800 bg-zinc-950">
      <ul className="flex">
        {TABS.map(({ to, label, icon: Icon, end }) => (
          <li key={to} className="min-w-0 flex-1">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                  isActive ? 'text-accent' : 'text-zinc-500 active:text-zinc-300'
                }`
              }
            >
              <Icon size={24} strokeWidth={2} aria-hidden />
              <span className="max-w-full truncate px-0.5">{label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
