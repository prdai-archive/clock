import type { Active, Session } from "../shared/types";

const HOUR_MS = 3_600_000;
const DAYS_PER_WEEK = 7;

// Lower bounds, in hours, for shades 1–4. Any time at all earns shade 1.
const LEVEL_HOURS = [0, 1, 3, 6] as const;

export type Level = 0 | 1 | 2 | 3 | 4;

export type CalendarDay = {
  key: string;
  date: number;
  ms: number;
  level: Level;
  future: boolean;
};

const pad = (n: number) => String(n).padStart(2, "0");

export function dayKey(epoch: number): string {
  const d = new Date(epoch);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const startOfDay = (epoch: number): number => {
  const d = new Date(epoch);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

const addDays = (epoch: number, days: number): number => {
  const d = new Date(epoch);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days).getTime();
};

/** Clocked-in milliseconds per local day, splitting sessions that cross midnight. */
export function dailyTotals(sessions: Session[], active: Active | null, now: number): Map<string, number> {
  const spans = active ? [...sessions, { start: active.start, end: now }] : sessions;
  const totals = new Map<string, number>();

  for (const { start, end } of spans) {
    let cursor = start;
    while (cursor < end) {
      const sliceEnd = Math.min(end, addDays(startOfDay(cursor), 1));
      const key = dayKey(cursor);
      totals.set(key, (totals.get(key) ?? 0) + sliceEnd - cursor);
      cursor = sliceEnd;
    }
  }
  return totals;
}

export function levelFor(ms: number): Level {
  if (ms <= 0) return 0;
  const hours = ms / HOUR_MS;
  return LEVEL_HOURS.filter((min) => hours >= min).length as Level;
}

/** `weeks` columns of Sunday-to-Saturday days, the last column holding today. */
export function buildCalendar(totals: Map<string, number>, today: number, weeks: number): CalendarDay[][] {
  const todayStart = startOfDay(today);
  const firstDay = addDays(todayStart, -new Date(todayStart).getDay() - (weeks - 1) * DAYS_PER_WEEK);

  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: DAYS_PER_WEEK }, (_, d) => {
      const date = addDays(firstDay, w * DAYS_PER_WEEK + d);
      const key = dayKey(date);
      const ms = totals.get(key) ?? 0;
      return { key, date, ms, level: levelFor(ms), future: date > todayStart };
    }),
  );
}
