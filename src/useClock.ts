import { useCallback, useEffect, useState } from "preact/hooks";
import type { ClockState } from "../shared/types";
import type { QuoteInput } from "../shared/quotes";
import { addQuote, type ClockAction, deleteQuote, fetchState, runAction, UnauthorizedError } from "./api";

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

  /** Runs an owner-only request. Resolves to an error message, or null on success. */
  const run = async (send: (password: string) => Promise<ClockState>): Promise<string | null> => {
    if (!password || busy) return "locked";
    setBusy(true);
    try {
      apply(await send(password));
      return null;
    } catch (e) {
      if (e instanceof UnauthorizedError) onUnauthorized();
      const message = (e as Error).message;
      setError(message);
      return message;
    } finally {
      setBusy(false);
    }
  };

  const act = (action: ClockAction) => run((pw) => runAction(action, pw));
  const quotes = {
    add: (input: QuoteInput) => run((pw) => addQuote(input, pw)),
    remove: (id: string) => run((pw) => deleteQuote(id, pw)),
  };

  return { state, offset, error, busy, act, quotes };
}
