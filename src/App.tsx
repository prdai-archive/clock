import { useState } from "preact/hooks";
import { Sidebar } from "./Sidebar";
import { Stopwatch } from "./Stopwatch";
import { load, save } from "./storage";
import { useClock } from "./useClock";
import { useNow } from "./useNow";

const PASSWORD_KEY = "clock.password";
const SIDEBAR_KEY = "clock.sidebar";
const WIDE_QUERY = "(min-width: 721px)";

const initialSidebarOpen = () => {
  const saved = load(SIDEBAR_KEY);
  return saved ? saved === "open" : matchMedia(WIDE_QUERY).matches;
};

export function App() {
  const [password, setPasswordState] = useState(() => load(PASSWORD_KEY));
  const [sidebarOpen, setSidebarOpenState] = useState(initialSidebarOpen);

  const setPassword = (value: string | null) => {
    save(PASSWORD_KEY, value);
    setPasswordState(value);
  };
  const toggleSidebar = () => {
    save(SIDEBAR_KEY, sidebarOpen ? "closed" : "open");
    setSidebarOpenState(!sidebarOpen);
  };

  const { state, offset, error, busy, act, quotes } = useClock(password, () => setPassword(null));
  const active = state?.active ?? null;
  const now = useNow(active !== null, offset);

  return (
    <div class="layout">
      <main>
        <Stopwatch
          active={active}
          now={now}
          quotes={state?.quotes ?? []}
          canControl={password !== null}
          busy={busy}
          onAction={act}
        />
        {error && <p class="error">{error}</p>}
      </main>
      <button
        class="toggle"
        aria-label={sidebarOpen ? "Hide history" : "Show history"}
        aria-expanded={sidebarOpen}
        onClick={toggleSidebar}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="1.6" />
          <line x1="15" y1="4" x2="15" y2="20" stroke="currentColor" stroke-width="1.6" />
        </svg>
      </button>
      <Sidebar
        open={sidebarOpen}
        sessions={state?.sessions ?? []}
        active={active}
        now={now}
        password={password}
        onPassword={setPassword}
        quotes={state?.quotes ?? []}
        busy={busy}
        onAddQuote={quotes.add}
        onRemoveQuote={quotes.remove}
      />
    </div>
  );
}
