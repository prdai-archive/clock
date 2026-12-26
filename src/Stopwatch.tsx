import type { Active } from "../shared/types";
import type { ClockAction } from "./api";
import { formatStopwatch } from "./format";
import { useNow } from "./useNow";

const MINUTE_MS = 60_000;
const RING_RADIUS = 48;

type Props = {
  active: Active | null;
  offset: number;
  canControl: boolean;
  busy: boolean;
  onAction: (action: ClockAction) => void;
};

export function Stopwatch({ active, offset, canControl, busy, onAction }: Props) {
  const now = useNow(active !== null, offset);
  const elapsed = active ? now - active.start : 0;

  return (
    <div class="stopwatch">
      <Dial elapsed={elapsed} />
      {canControl ? (
        <div class="controls">
          {active ? (
            <button class="round red" disabled={busy} onClick={() => onAction("stop")}>
              Stop
            </button>
          ) : (
            <button class="round green" disabled={busy} onClick={() => onAction("start")}>
              Start
            </button>
          )}
        </div>
      ) : (
        <p class="hint">{active ? "Clocked in" : "Not clocked in"}</p>
      )}
    </div>
  );
}

function Dial({ elapsed }: { elapsed: number }) {
  const progress = ((elapsed % MINUTE_MS) / MINUTE_MS) * 100;
  const text = formatStopwatch(elapsed);

  return (
    <div class="dial">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle class="track" cx="50" cy="50" r={RING_RADIUS} pathLength={100} />
        <circle
          class="progress"
          cx="50"
          cy="50"
          r={RING_RADIUS}
          pathLength={100}
          stroke-dasharray="100"
          stroke-dashoffset={100 - progress}
        />
      </svg>
      <div class="readout" data-long={text.length > 8}>
        {text}
      </div>
    </div>
  );
}
