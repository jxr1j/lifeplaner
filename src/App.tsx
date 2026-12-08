import { lazy, Suspense } from 'react';
import { HashRouter, Route, Routes } from 'react-router';
import { TabBar } from './components/TabBar';
import { Toaster } from './components/Toast';
import { UpdateBanner } from './components/UpdateBanner';
import { ArchivePage } from './features/habits/ArchivePage';
import { HabitDetailPage } from './features/habits/HabitDetailPage';
import { HabitFormPage } from './features/habits/HabitFormPage';
import { HabitsPage } from './features/habits/HabitsPage';
import { StopTimerDialog } from './features/timer/StopTimerDialog';
import { TimerBar } from './features/timer/TimerBar';
import { TimerPage } from './features/timer/TimerPage';
import { TodayPage } from './features/today/TodayPage';

const BirthdaysPage = lazy(() => import('./features/birthdays/BirthdaysPage'));
const PersonPage = lazy(() => import('./features/birthdays/PersonPage'));
const PersonFormPage = lazy(() => import('./features/birthdays/PersonFormPage'));
const SettingsPage = lazy(() => import('./features/settings/SettingsPage'));
const PausesPage = lazy(() => import('./features/settings/PausesPage'));
const CalendarPage = lazy(() => import('./features/settings/CalendarPage'));

function Layout() {
  return (
    <div className="flex h-dvh flex-col">
      <div className="pt-safe shrink-0 bg-zinc-950" />
      <TimerBar />
      <main className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<TodayPage />} />
            <Route path="/timer" element={<TimerPage />} />
            <Route path="/habits" element={<HabitsPage />} />
            <Route path="/habits/new" element={<HabitFormPage />} />
            <Route path="/habits/archive" element={<ArchivePage />} />
            <Route path="/habits/:id" element={<HabitDetailPage />} />
            <Route path="/habits/:id/edit" element={<HabitFormPage />} />
            <Route path="/birthdays" element={<BirthdaysPage />} />
            <Route path="/birthdays/new" element={<PersonFormPage />} />
            <Route path="/birthdays/:id" element={<PersonPage />} />
            <Route path="/birthdays/:id/edit" element={<PersonFormPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/settings/pauses" element={<PausesPage />} />
            <Route path="/settings/calendar" element={<CalendarPage />} />
            <Route path="*" element={<TodayPage />} />
          </Routes>
        </Suspense>
      </main>
      <TabBar />
      <UpdateBanner />
      <Toaster />
      <StopTimerDialog />
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <Layout />
    </HashRouter>
  );
}
