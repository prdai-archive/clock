import { useMemo, useState } from "preact/hooks";
import type { Active, Session } from "../shared/types";
import { buildCalendar, type CalendarDay, dailyTotals } from "./heatmap";
import { formatDuration } from "./format";

const CELL = 10;
const GAP = 2;
const STEP = CELL + GAP;
const LABEL_WIDTH = 24;
const HEADER_HEIGHT = 14;
const MIN_MONTH_GAP = 3; // columns between month labels, so they never overlap
const DAY_LABELS = [
  [1, "Mon"],
  [3, "Wed"],
  [5, "Fri"],
] as const;
const LEVELS = [0, 1, 2, 3, 4] as const;
const MINUTE_MS = 60_000;

type Props = {
  weeks: number;
  sessions: Session[];
  active: Active | null;
  now: number;
};

const formatCellDay = (epoch: number) =>
  new Date(epoch).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });

const describe = (day: CalendarDay) =>
  `${day.ms > 0 ? formatDuration(day.ms) : "Nothing"} on ${formatCellDay(day.date)}`;

export function Activity({ weeks: weekCount, sessions, active, now }: Props) {
  // A running session changes the totals every frame; minute precision is plenty here.
  const minute = Math.floor(now / MINUTE_MS) * MINUTE_MS;
  const weeks = useMemo(
    () => buildCalendar(dailyTotals(sessions, active, minute), minute, weekCount),
    [sessions, active, minute, weekCount],
  );
  const [hovered, setHovered] = useState<CalendarDay | null>(null);

  const days = weeks.flat().filter((d) => !d.future);
  const total = days.reduce((sum, d) => sum + d.ms, 0);
  const activeDays = days.filter((d) => d.ms > 0).length;

  const width = LABEL_WIDTH + weekCount * STEP - GAP;
  const height = HEADER_HEIGHT + 7 * STEP - GAP;

  return (
    <div class="activity">
      <div class="activity-grid">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`${formatDuration(total)} clocked in over the last ${weekCount} weeks`}
          onPointerLeave={() => setHovered(null)}
        >
          {monthLabels(weeks).map(([col, label]) => (
            <text key={col} x={LABEL_WIDTH + col * STEP} y={HEADER_HEIGHT - 5} class="label">
              {label}
            </text>
          ))}
          {DAY_LABELS.map(([row, label]) => (
            <text key={row} x={0} y={HEADER_HEIGHT + row * STEP + CELL - 1} class="label">
              {label}
            </text>
          ))}
          {weeks.map((week, col) =>
            week.map(
              (day, row) =>
                !day.future && (
                  <rect
                    key={day.key}
                    x={LABEL_WIDTH + col * STEP}
                    y={HEADER_HEIGHT + row * STEP}
                    width={CELL}
                    height={CELL}
                    rx={2}
                    class={`cell l${day.level}`}
                    data-hovered={hovered?.key === day.key}
                    onPointerEnter={() => setHovered(day)}
                  >
                    <title>{describe(day)}</title>
                  </rect>
                ),
            ),
          )}
        </svg>
      </div>
      <div class="activity-footer">
        <span class="muted">{hovered ? describe(hovered) : `${formatDuration(total)} over ${activeDays} days`}</span>
        <span class="legend" aria-hidden="true">
          Less
          {LEVELS.map((l) => (
            <i key={l} class={`cell l${l}`} />
          ))}
          More
        </span>
      </div>
    </div>
  );
}

/** Column index and short month name for each month that starts inside the grid. */
function monthLabels(weeks: CalendarDay[][]): [number, string][] {
  const monthName = (epoch: number) => new Date(epoch).toLocaleDateString([], { month: "short" });
  const starts = weeks.flatMap((week, col): [number, string][] => {
    const first = week.find((d) => new Date(d.date).getDate() === 1);
    return first ? [[col, monthName(first.date)]] : [];
  });
  // Name the partial month the grid opens with, if there's room before the next label.
  const opening: [number, string][] =
    starts.length === 0 || starts[0][0] >= MIN_MONTH_GAP ? [[0, monthName(weeks[0][0].date)]] : [];
  return [...opening, ...starts].filter(([col], i, all) => i === 0 || col - all[i - 1][0] >= MIN_MONTH_GAP);
}
