import { useEffect, useState } from "preact/hooks";

export function useNow(running: boolean, offset: number, intervalMs?: number): number {
  const [now, setNow] = useState(() => Date.now() + offset);

  useEffect(() => {
    setNow(Date.now() + offset);
    if (!running) return;
    if (intervalMs !== undefined) {
      const id = setInterval(() => setNow(Date.now() + offset), intervalMs);
      return () => clearInterval(id);
    }
    let frame = requestAnimationFrame(function tick() {
      setNow(Date.now() + offset);
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [running, offset, intervalMs]);

  return now;
}
