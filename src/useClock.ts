import { useCallback, useEffect, useState } from "preact/hooks";
import type { ClockState } from "../shared/types";
import { type ClockAction, deleteSession, fetchState, runAction, UnauthorizedError } from "./api";

const POLL_MS = 30_000;

export function useClock(password: string | null, onUnauthorized: () => void) {
  const [state, setState] = useState<ClockState | null>(null);
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const apply = useCallback((next: ClockState) => {
    setState(next);
    setOffset(next.now - Date.now());
    setError(null);
  }, []);

  useEffect(() => {
    const refresh = () => fetchState().then(apply, (e: Error) => setError(e.message));
    const onVisible = () => document.visibilityState === "visible" && refresh();
    refresh();
    const timer = setInterval(refresh, POLL_MS);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [apply]);

  const run = async (call: (password: string) => Promise<ClockState>) => {
    if (!password || busy) return;
    setBusy(true);
    try {
      apply(await call(password));
    } catch (e) {
      if (e instanceof UnauthorizedError) onUnauthorized();
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const act = (action: ClockAction) => run((pw) => runAction(action, pw));
  const remove = (id: string) => run((pw) => deleteSession(id, pw));

  return { state, offset, error, busy, act, remove };
}
