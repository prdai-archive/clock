import { useMemo, useState } from "preact/hooks";
import type { Active, Session } from "../shared/types";
import { ActivityPanel } from "./ActivityPanel";
import { verifyPassword } from "./api";
import { formatDay, formatDuration, formatTime } from "./format";
import { useNow } from "./useNow";

const SECOND_MS = 1000;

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
};

export function Sidebar({ open, sessions, active, offset, password, onPassword, onDelete }: Props) {
  const total = useMemo(() => sessions.reduce((sum, s) => sum + s.end - s.start, 0), [sessions]);
  const groups = useMemo(() => groupByDay(sessions), [sessions]);

  return (
    <aside class="sidebar" data-open={open} aria-hidden={!open} inert={!open}>
      <header>
        <h2>Clock-ins</h2>
        <p class="muted">
          {sessions.length} sessions · {formatDuration(total)} total
        </p>
      </header>
      <div class="history">
        {active && <NowRow start={active.start} offset={offset} />}
        {groups.map((group) => (
          <DaySection
            key={group.day}
            group={group}
            onDelete={password ? (s) => confirmDelete(s, onDelete) : undefined}
          />
        ))}
        {sessions.length === 0 && !active && <p class="muted">No clock-ins yet.</p>}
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

const MINUTE_MS = 60_000;

function NowRow({ start, offset }: { start: number; offset: number }) {
  const now = useNow(true, offset, SECOND_MS);
  const elapsed = Math.max(0, now - start);
  const initialDelay = useMemo(() => -((Math.max(0, Date.now() + offset - start) % MINUTE_MS) / 1000), [start, offset]);

  return (
    <section class="live-card" aria-label="Current session">
      <div class="live-card-left">
        <svg class="mini-dial" viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">
          <circle class="track" cx="8" cy="8" r="6" />
          <circle class="arc" cx="8" cy="8" r="6" style={{ animationDelay: `${initialDelay}s` }} />
        </svg>
        <div class="live-card-meta">
          <span class="live-card-range">{formatTime(start)} – now</span>
          <span class="live-card-sub">Current session</span>
        </div>
      </div>
      <span class="live-card-time">{formatDuration(elapsed)}</span>
    </section>
  );
}

type DaySectionProps = {
  group: DayGroup;
  onDelete?: (session: Session) => void;
};

function DaySection({ group, onDelete }: DaySectionProps) {
  const [expanded, setExpanded] = useState(false);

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
          <span class="day-total">{formatDuration(group.total)}</span>
        </button>
      </h3>
      <div class="day-collapse" data-open={expanded} aria-hidden={!expanded} inert={!expanded}>
        <div class="day-rows">
          <div class="day-rows-inner">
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

export function groupByDay(sessions: Session[]): DayGroup[] {
  const groups = new Map<string, DayGroup>();
  for (const s of sessions) {
    const day = formatDay(s.start);
    const duration = s.end - s.start;
    const existing = groups.get(day);
    if (existing) {
      existing.total += duration;
      existing.items.push(s);
    } else {
      groups.set(day, { day, total: duration, items: [s] });
    }
  }
  return [...groups.values()];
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
