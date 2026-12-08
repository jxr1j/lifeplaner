/** Local calendar day, "YYYY-MM-DD". */
export type DayKey = string;

/** check: tick off · number: value with unit · time: seconds · quit: habit to break ("seit X Tagen") */
export type HabitKind = 'check' | 'number' | 'time' | 'quit';

/** Weekday 1 = Monday … 7 = Sunday */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type Frequency =
  | { type: 'daily' }
  /** x days per week (check: ticked; number/time: daily target reached) */
  | { type: 'timesPerWeek'; times: number }
  /** only on these weekdays */
  | { type: 'weekdays'; days: Weekday[] }
  /** number/time: the target is a weekly sum (e.g. 2 h per week) */
  | { type: 'weeklySum' };

export type DayPart = 'morning' | 'day' | 'evening' | 'any';

export interface Habit {
  id: string;
  name: string;
  emoji: string;
  /** key of HABIT_COLORS */
  color: string;
  kind: HabitKind;
  /** number: units · time: seconds. Per day, or per week for weeklySum. */
  target?: number;
  /** number habits, e.g. "Schritte" */
  unit?: string;
  frequency: Frequency;
  dayPart: DayPart;
  order: number;
  /** first day that counts (stats, streaks, quit counter) */
  startDate: DayKey;
  archivedAt?: number;
  createdAt: number;
}

/** One value per habit and day: check = 1, number = the day's value. Time habits use sessions. */
export interface Entry {
  /** `${habitId}|${date}` */
  id: string;
  habitId: string;
  date: DayKey;
  value: number;
  updatedAt: number;
}

export type SessionSource = 'stopwatch' | 'countdown' | 'manual';

export interface TimeSession {
  id: string;
  habitId: string;
  /** day the time counts for (day of the start) */
  date: DayKey;
  /** start timestamp in ms */
  start: number;
  /** seconds */
  duration: number;
  source: SessionSource;
  /** manual entry without a start time (start is noon then) */
  noTime?: boolean;
}

/** The one running timer. Only the start is stored, the duration is always derived from it. */
export interface ActiveTimer {
  id: 'active';
  habitId: string;
  startedAt: number;
  /** countdown length in seconds; absent for the stopwatch */
  countdown?: number;
}

export interface Relapse {
  id: string;
  habitId: string;
  date: DayKey;
  createdAt: number;
}

export interface Pause {
  id: string;
  /** null: applies to all habits */
  habitId: string | null;
  from: DayKey;
  to: DayKey;
  reason?: string;
}

export interface DayLog {
  date: DayKey;
  note?: string;
  /** 1–5 */
  mood?: number;
}

export interface GiftIdea {
  id: string;
  text: string;
  done: boolean;
}

export interface Person {
  id: string;
  name: string;
  /** 1–12 */
  month: number;
  /** 1–31 */
  day: number;
  year?: number;
  phone?: string;
  gifts: GiftIdea[];
  createdAt: number;
}

export interface KvEntry {
  key: string;
  value: unknown;
}

export interface Settings {
  /** text for WhatsApp/SMS, placeholders {name} and {alter} */
  congratsTemplate: string;
  /** country code used for numbers like 079 …, without "+" */
  countryCode: string;
  /** time of the birthday alarms, "HH:MM" */
  birthdayAlarmTime: string;
  /** alarm on the day itself */
  birthdayAlarmOnDay: boolean;
  /** second alarm x days before (same time); 0 = off */
  birthdayAlarmDaysBefore: number;
  /** daily "Gewohnheiten abhaken" reminder, "HH:MM" */
  habitReminderTime: string;
  /** keep the screen on while a countdown runs */
  keepScreenOn: boolean;
  timerSound: boolean;
  lastBackupAt?: number;
}

export const DEFAULT_SETTINGS: Settings = {
  congratsTemplate: 'Alles Gute zum Geburtstag, {name}! 🎉',
  countryCode: '41',
  birthdayAlarmTime: '09:00',
  birthdayAlarmOnDay: true,
  birthdayAlarmDaysBefore: 7,
  habitReminderTime: '21:00',
  keepScreenOn: true,
  timerSound: true,
};
