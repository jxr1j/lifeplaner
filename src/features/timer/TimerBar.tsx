import { useLiveQuery } from 'dexie-react-hooks';
import { Square, Timer } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { showToast } from '../../components/Toast';
import { db } from '../../db/db';
import { useSettings } from '../../db/settings';
import { habitColor } from '../../domain/habits';
import { timerState } from '../../domain/timer';
import { useNow } from '../../hooks/useNow';
import { useWakeLock } from '../../hooks/useWakeLock';
import { playAlarm } from '../../lib/alarm';
import { formatClock, formatDuration } from '../../lib/format';
import { finishCountdownIfDue } from '../../stores/timerStore';
import { requestStopTimer } from './timerActions';

/** Pinned at the top while a timer runs; also ends countdowns (sound + vibration while the app is open). */
export function TimerBar() {
  const timer = useLiveQuery(() => db.timer.get('active'), []);
  const habit = useLiveQuery(() => (timer ? db.habits.get(timer.habitId) : undefined), [timer?.habitId]);
  const settings = useSettings();
  const now = useNow(1000, !!timer);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const finishing = useRef(false);

  useWakeLock(!!timer && timer.countdown !== undefined && settings.keepScreenOn);

  const state = timer ? timerState(timer, now) : undefined;

  useEffect(() => {
    if (!timer || !state?.finished || finishing.current) return;
    finishing.current = true;
    // ended just now (app open): alarm; ended long ago (app was closed): only credit it
    const endedAgo = now - (timer.startedAt + (timer.countdown ?? 0) * 1000);
    const live = endedAgo < 15_000 && document.visibilityState === 'visible';
    if (live) playAlarm({ sound: settings.timerSound, vibrate: true });
    void finishCountdownIfDue(db, now)
      .then(async (session) => {
        if (!session) return;
        const name = (await db.habits.get(session.habitId))?.name ?? 'Countdown';
        showToast(`${live ? 'Countdown fertig' : 'Countdown war fertig'} – ${name}: ${formatDuration(session.duration)} gutgeschrieben`, undefined, 6000);
      })
      .finally(() => {
        finishing.current = false;
      });
  }, [timer, state?.finished, now, settings.timerSound]);

  if (!timer || !state || pathname === '/timer') return null;
  const color = habit ? habitColor(habit) : '#6366f1';
  return (
    <div className="border-b border-zinc-800 bg-zinc-900 px-2">
      <div className="flex h-14 items-center gap-1">
        <button
          type="button"
          onClick={() => navigate('/timer')}
          className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-xl px-2 text-left active:bg-zinc-800"
          aria-label="Timer öffnen"
        >
          <span className="relative flex size-9 shrink-0 items-center justify-center rounded-full text-lg" style={{ background: `${color}33` }}>
            {habit?.emoji ?? <Timer size={18} />}
            <span className="absolute -top-0.5 -right-0.5 size-2.5 animate-pulse rounded-full" style={{ background: color }} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm text-zinc-400">{habit?.name ?? 'Timer'}{timer.countdown !== undefined ? ' · Countdown' : ''}</span>
            <span className="block text-lg leading-tight font-semibold tabular-nums">
              {state.remaining !== undefined ? formatClock(state.remaining) : formatClock(state.elapsed)}
            </span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => void requestStopTimer()}
          aria-label="Timer stoppen"
          className="flex min-h-12 items-center gap-2 rounded-xl bg-zinc-800 px-4 font-semibold active:bg-zinc-700"
        >
          <Square size={16} fill="currentColor" /> Stopp
        </button>
      </div>
    </div>
  );
}
