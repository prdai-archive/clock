import { useState } from "preact/hooks";
import type { QuoteInput } from "../shared/quotes";
import type { Active, Quote, Session } from "../shared/types";
import { ActivityPanel } from "./ActivityPanel";
import { verifyPassword } from "./api";
import { formatDay, formatDuration, formatTime } from "./format";
import { QuotesButton } from "./QuotesDialog";

type Props = {
  open: boolean;
  sessions: Session[];
  active: Active | null;
  now: number;
  password: string | null;
  onPassword: (password: string | null) => void;
  quotes: Quote[];
  busy: boolean;
  onAddQuote: (input: QuoteInput) => Promise<string | null>;
  onRemoveQuote: (id: string) => Promise<string | null>;
};

export function Sidebar(props: Props) {
  const { open, sessions, active, now, password, onPassword } = props;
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
        {groupByDay(sessions).map(([day, items]) => (
          <section key={day}>
            <h3>{day}</h3>
            {items.map((s) => (
              <Row key={s.id} start={s.start} end={s.end} duration={s.end - s.start} />
            ))}
          </section>
        ))}
        {sessions.length === 0 && !active && <p class="muted">No clock-ins yet.</p>}
      </div>
      <ActivityPanel sessions={sessions} active={active} now={now} />
      <footer>
        {password ? (
          <div class="owner-actions">
            <QuotesButton
              quotes={props.quotes}
              busy={props.busy}
              onAdd={props.onAddQuote}
              onRemove={props.onRemoveQuote}
            />
            <button class="link" onClick={() => onPassword(null)}>
              Lock
            </button>
          </div>
        ) : (
          <UnlockForm onUnlock={onPassword} />
        )}
      </footer>
    </aside>
  );
}

function Row({ start, end, duration }: { start: number; end: number | null; duration: number }) {
  return (
    <div class="row">
      <span>
        {formatTime(start)} – {end === null ? "now" : formatTime(end)}
      </span>
      <span class="muted">{formatDuration(duration)}</span>
    </div>
  );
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
