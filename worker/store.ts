import type { QuoteInput } from "../shared/quotes";
import type { Active, ClockState, Quote, Session } from "../shared/types";

const ACTIVE_KEY = "active";
const SESSIONS_KEY = "sessions";
const QUOTES_KEY = "quotes";

// Keeps the quotes value, which every /api/state read loads, small.
export const MAX_QUOTES = 200;

export class ConflictError extends Error {}
export class ValidationError extends Error {}

export async function readState(kv: KVNamespace): Promise<ClockState> {
  const [active, sessions, quotes] = await Promise.all([
    kv.get<Active>(ACTIVE_KEY, "json"),
    kv.get<Session[]>(SESSIONS_KEY, "json"),
    kv.get<Quote[]>(QUOTES_KEY, "json"),
  ]);
  return { now: Date.now(), active, sessions: sessions ?? [], quotes: quotes ?? [] };
}

export async function start(kv: KVNamespace): Promise<ClockState> {
  const state = await readState(kv);
  if (state.active) throw new ConflictError("already clocked in");

  const active: Active = { start: state.now };
  await kv.put(ACTIVE_KEY, JSON.stringify(active));
  return { ...state, active };
}

export async function stop(kv: KVNamespace): Promise<ClockState> {
  const state = await readState(kv);
  if (!state.active) throw new ConflictError("not clocked in");

  const session: Session = { id: crypto.randomUUID(), start: state.active.start, end: state.now };
  const sessions = [session, ...state.sessions];
  await kv.put(SESSIONS_KEY, JSON.stringify(sessions));
  await kv.delete(ACTIVE_KEY);
  return { ...state, active: null, sessions };
}

export async function addQuote(kv: KVNamespace, input: QuoteInput): Promise<ClockState> {
  const state = await readState(kv);
  if (state.quotes.length >= MAX_QUOTES) throw new ValidationError(`you can keep up to ${MAX_QUOTES} quotes`);

  const quotes = [...state.quotes, { id: crypto.randomUUID(), ...input }];
  await kv.put(QUOTES_KEY, JSON.stringify(quotes));
  return { ...state, quotes };
}

export async function deleteQuote(kv: KVNamespace, id: string): Promise<ClockState> {
  const state = await readState(kv);
  const quotes = state.quotes.filter((q) => q.id !== id);
  if (quotes.length !== state.quotes.length) await kv.put(QUOTES_KEY, JSON.stringify(quotes));
  return { ...state, quotes };
}
