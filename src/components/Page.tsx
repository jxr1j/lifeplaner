import { ChevronLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { useLocation } from 'react-router';
import { parentPath, useBack } from '../hooks/useBack';

interface PageProps {
  title: ReactNode;
  /** show a back button (navigates back in history) */
  back?: boolean;
  actions?: ReactNode;
  /** content directly under the title row, stays sticky (e.g. search field) */
  sticky?: ReactNode;
  children: ReactNode;
}

export function Page({ title, back, actions, sticky, children }: PageProps) {
  const { pathname } = useLocation();
  const goBack = useBack(parentPath(pathname));
  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-20 bg-zinc-950/95 backdrop-blur">
        <div className="flex h-14 items-center gap-1 px-2">
          {back ? (
            <button
              type="button"
              onClick={goBack}
              className="flex size-12 items-center justify-center rounded-full text-zinc-300 active:bg-zinc-800"
              aria-label="Zurück"
            >
              <ChevronLeft size={28} />
            </button>
          ) : (
            <span className="w-2" />
          )}
          <h1 className="min-w-0 flex-1 truncate text-xl font-semibold">{title}</h1>
          {actions && <div className="flex items-center gap-1">{actions}</div>}
        </div>
        {sticky}
      </header>
      <div className="px-4 pb-28">{children}</div>
    </div>
  );
}

export function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex size-12 items-center justify-center rounded-full text-zinc-300 active:bg-zinc-800"
    >
      {children}
    </button>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mt-6 mb-2 flex items-center justify-between px-1">
      <h2 className="text-sm font-semibold tracking-wide text-zinc-400 uppercase">{children}</h2>
      {action}
    </div>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl bg-zinc-900 ${className}`}>{children}</div>;
}

export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-3 text-zinc-600">{icon}</div>
      <p className="text-lg font-semibold text-zinc-200">{title}</p>
      {text && <p className="mt-1 text-zinc-400">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
