import { useEffect, useState } from "preact/hooks";

export function useNow(running: boolean, offset: number): number {
  const [now, setNow] = useState(() => Date.now() + offset);

  useEffect(() => {
    setNow(Date.now() + offset);
    if (!running) return;
    let frame = requestAnimationFrame(function tick() {
      setNow(Date.now() + offset);
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [running, offset]);

  return now;
}
