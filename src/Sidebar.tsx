import { useState } from "preact/hooks";
import type { Active, Session } from "../shared/types";
import { ActivityPanel } from "./ActivityPanel";
import { verifyPassword } from "./api";
import { formatDay, formatDuration, formatTime } from "./format";

type Props = {
  open: boolean;
  sessions: Session[];
  active: Active | null;
  now: number;
  password: string | null;
  onPassword: (password: string | null) => void;
  onDelete: (id: string) => void;
};

export function Sidebar({ open, sessions, active, now, password, onPassword, onDelete }: Props) {
  const total = sessions.reduce((sum, s) => sum + s.end - s.start, 0);

  return (
    <aside class="sidebar" data-open={open} aria-hidden={!open} inert={!open}>
      <header>
        <h2>Clock-ins</h2>
        <p class="muted">
          {sessions.length} sessions · {formatDuration(total)} total
        </p>
      </header>
      <div class="history">
        {active && (
          <section>
            <h3>Now</h3>
            <Row start={active.start} end={null} duration={now - active.start} />
          </section>
        )}
        {groupByDay(sessions).map(([day, items]) => {
          const dayTotal = items.reduce((sum, s) => sum + s.end - s.start, 0);
          return (
            <section key={day}>
              <h3 class="day-head">
                <span>{day}</span>
                <span class="day-total">{formatDuration(dayTotal)}</span>
              </h3>
              {items.map((s) => (
                <Row
                  key={s.id}
                  start={s.start}
                  end={s.end}
                  duration={s.end - s.start}
                  onDelete={password ? () => confirmDelete(s, onDelete) : undefined}
                />
              ))}
            </section>
          );
        })}
        {sessions.length === 0 && !active && <p class="muted">No clock-ins yet.</p>}
      </div>
      <ActivityPanel sessions={sessions} active={active} now={now} />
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

type RowProps = {
  start: number;
  end: number | null;
  duration: number;
  onDelete?: () => void;
};

function Row({ start, end, duration, onDelete }: RowProps) {
  const range = `${formatTime(start)} – ${end === null ? "now" : formatTime(end)}`;
  return (
    <div class="row">
      <span>{range}</span>
      <span class="row-end">
        <span class="muted">{formatDuration(duration)}</span>
        {onDelete && (
          <button class="delete" aria-label={`Delete clock-in ${range}`} title="Delete" onClick={onDelete}>
            <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
            </svg>
          </button>
        )}
      </span>
    </div>
  );
}

function confirmDelete(session: Session, onDelete: (id: string) => void) {
  const label = `${formatDay(session.start)}, ${formatTime(session.start)} – ${formatTime(session.end)}`;
  if (confirm(`Delete the clock-in from ${label}? This can't be undone.`)) onDelete(session.id);
}

function groupByDay(sessions: Session[]): [string, Session[]][] {
  const groups = new Map<string, Session[]>();
  for (const s of sessions) {
    const day = formatDay(s.start);
    groups.set(day, [...(groups.get(day) ?? []), s]);
  }
  return [...groups];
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
