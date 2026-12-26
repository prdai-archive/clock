import { useRef } from "preact/hooks";
import type { Active, Session } from "../shared/types";
import { Activity } from "./Activity";
import { useNow } from "./useNow";

// Few enough weeks that the cells stay big in the 340px sidebar.
const SIDEBAR_WEEKS = 16;
// A full year, like GitHub's contribution graph.
const EXPANDED_WEEKS = 53;
const MINUTE_MS = 60_000;

type Props = {
  sessions: Session[];
  active: Active | null;
  offset: number;
};

export function ActivityPanel({ sessions, active, offset }: Props) {
  const now = useNow(active !== null, offset, MINUTE_MS);
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  const open = () => {
    const el = dialog.current;
    if (!el) return;
    el.showModal();
    // On narrow screens the year scrolls sideways; start at the most recent week.
    const grid = el.querySelector(".activity-grid");
    if (grid) grid.scrollLeft = grid.scrollWidth;
  };
  // Clicks on the backdrop land on the <dialog> itself; clicks inside land on its children.
  const onDialogClick = (e: MouseEvent) => e.target === dialog.current && close();

  return (
    <section class="activity-panel">
      <div class="activity-head">
        <h3>Activity</h3>
        <button class="icon" aria-label="Expand activity" onClick={open}>
          <ExpandIcon />
        </button>
      </div>
      <Activity weeks={SIDEBAR_WEEKS} sessions={sessions} active={active} now={now} />

      <dialog ref={dialog} class="activity-dialog" aria-label="Activity" onClick={onDialogClick}>
        <div class="activity-dialog-body">
          <div class="activity-head">
            <div>
              <h2>Activity</h2>
              <p class="muted">Hours clocked in per day, last 12 months</p>
            </div>
            <button class="icon" aria-label="Close" onClick={close}>
              <CloseIcon />
            </button>
          </div>
          <Activity weeks={EXPANDED_WEEKS} sessions={sessions} active={active} now={now} />
        </div>
      </dialog>
    </section>
  );
}

const ExpandIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
    <path
      d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
);

const CloseIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
  </svg>
);
