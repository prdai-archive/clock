import { useMemo, useState } from "preact/hooks";
import type { Active, Session } from "../shared/types";
import { ActivityPanel } from "./ActivityPanel";
import { verifyPassword } from "./api";
import { formatDay, formatDuration, formatTime } from "./format";
import { useNow } from "./useNow";

const SECOND_MS = 1000;
const MINUTE_MS = 60_000;

type Props = {
  open: boolean;
  sessions: Session[];
  active: Active | null;
  offset: number;
  password: string | null;
  onPassword: (password: string | null) => void;
  onDelete: (id: string) => void;
};

export type DayGroup = {
  day: string;
  total: number;
  items: Session[];
  active: Active | null;
};

export function Sidebar({ open, sessions, active, offset, password, onPassword, onDelete }: Props) {
  const total = useMemo(() => sessions.reduce((sum, s) => sum + s.end - s.start, 0), [sessions]);
  const groups = useMemo(() => groupByDay(sessions, active), [sessions, active]);
  const today = formatDay(Date.now() + offset);

  return (
    <aside class="sidebar" data-open={open} aria-hidden={!open} inert={!open}>
      <header>
        <h2>Clock-ins</h2>
        <SidebarSummary count={sessions.length} total={total} active={active} offset={offset} />
      </header>
      <div class="history">
        {groups.map((group) => (
          <DaySection
            key={group.day}
            group={group}
            defaultOpen={group.day === today || group.active !== null}
            offset={offset}
            onDelete={password ? (s) => confirmDelete(s, onDelete) : undefined}
          />
        ))}
        {groups.length === 0 && <p class="muted">No clock-ins yet.</p>}
      </div>
      <ActivityPanel sessions={sessions} active={active} offset={offset} />
      <footer>
        {password ? (
          <button class="link" onClick={() => onPassword(null)}>
            Lock
          </button>
        ) : (
          <UnlockForm onUnlock={onPassword} />
        )}
      </footer>
    </aside>
  );
}

function SidebarSummary({
  count,
  total,
  active,
  offset,
}: {
  count: number;
  total: number;
  active: Active | null;
  offset: number;
}) {
  const now = useNow(active !== null, offset, SECOND_MS);
  const elapsed = active ? Math.max(0, now - active.start) : 0;
  return (
    <p class="muted">
      {count} sessions · {formatDuration(total + elapsed)} total
    </p>
  );
}

const MiniDial = ({ size, delay }: { size: number; delay: number }) => (
  <svg class="mini-dial" viewBox="0 0 16 16" width={size} height={size} aria-hidden="true">
    <circle class="track" cx="8" cy="8" r="6" />
    <circle class="arc" cx="8" cy="8" r="6" style={{ animationDelay: `${delay}s` }} />
  </svg>
);

type DaySectionProps = {
  group: DayGroup;
  defaultOpen: boolean;
  offset: number;
  onDelete?: (session: Session) => void;
};

function DaySection({ group, defaultOpen, offset, onDelete }: DaySectionProps) {
  const [expanded, setExpanded] = useState(defaultOpen);
  const now = useNow(group.active !== null, offset, SECOND_MS);
  const liveElapsed = group.active ? Math.max(0, now - group.active.start) : 0;
  const dialDelay = useMemo(
    () => (group.active ? -((Math.max(0, Date.now() + offset - group.active.start) % MINUTE_MS) / 1000) : 0),
    [group.active?.start, offset],
  );

  return (
    <section class="day">
      <h3 class="day-heading">
        <button
          type="button"
          class="day-head"
          aria-expanded={expanded}
          onClick={() => setExpanded((was) => !was)}
        >
          <span class="day-label">
            <ChevronIcon />
            <span>{group.day}</span>
          </span>
          <span class={group.active ? "day-total live" : "day-total"}>
            {group.active && <MiniDial size={11} delay={dialDelay} />}
            <span>{formatDuration(group.total + liveElapsed)}</span>
          </span>
        </button>
      </h3>
      <div class="day-collapse" data-open={expanded} aria-hidden={!expanded} inert={!expanded}>
        <div class="day-rows">
          <div class="day-rows-inner">
            {group.active && (
              <div class="row live-row">
                <span class="row-live-left">
                  <span class="live-gutter">
                    <MiniDial size={12} delay={dialDelay} />
                  </span>
                  <span>{formatTime(group.active.start)} – now</span>
                </span>
                <span class="row-duration">{formatDuration(liveElapsed)}</span>
              </div>
            )}
            {group.items.map((s) => (
              <Row
                key={s.id}
                start={s.start}
                end={s.end}
                duration={s.end - s.start}
                onDelete={onDelete ? () => onDelete(s) : undefined}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

const ChevronIcon = () => (
  <svg class="chevron" viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
    <path
      d="M6 3.5L10.5 8L6 12.5"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
);

type RowProps = {
  start: number;
  end: number;
  duration: number;
  onDelete?: () => void;
};

function Row({ start, end, duration, onDelete }: RowProps) {
  const range = `${formatTime(start)} – ${formatTime(end)}`;
  return (
    <div class="row">
      <span>{range}</span>
      <span class="row-duration muted">{formatDuration(duration)}</span>
      {onDelete && (
        <button class="delete" aria-label={`Delete clock-in ${range}`} title="Delete" onClick={onDelete}>
          <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
          </svg>
        </button>
      )}
    </div>
  );
}

function confirmDelete(session: Session, onDelete: (id: string) => void) {
  const label = `${formatDay(session.start)}, ${formatTime(session.start)} – ${formatTime(session.end)}`;
  if (confirm(`Delete the clock-in from ${label}? This can't be undone.`)) onDelete(session.id);
}

export function groupByDay(sessions: Session[], active: Active | null = null): DayGroup[] {
  const groups = new Map<string, DayGroup>();
  for (const s of sessions) {
    const day = formatDay(s.start);
    const duration = s.end - s.start;
    const existing = groups.get(day);
    if (existing) {
      existing.total += duration;
      existing.items.push(s);
    } else {
      groups.set(day, { day, total: duration, items: [s], active: null });
    }
  }
  if (!active) return [...groups.values()];

  const activeDay = formatDay(active.start);
  const existing = groups.get(activeDay);
  if (existing) {
    existing.active = active;
    return [...groups.values()];
  }
  return [{ day: activeDay, total: 0, items: [], active }, ...groups.values()];
}

function UnlockForm({ onUnlock }: { onUnlock: (password: string) => void }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: Event) => {
    e.preventDefault();
    try {
      await verifyPassword(value);
      onUnlock(value);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <form class="unlock" onSubmit={submit}>
      <input
        type="password"
        placeholder="Password"
        autocomplete="current-password"
        value={value}
        onInput={(e) => setValue(e.currentTarget.value)}
      />
      <button type="submit" disabled={!value}>
        Unlock
      </button>
      {error && <p class="error">{error}</p>}
    </form>
  );
}
