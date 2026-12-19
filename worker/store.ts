import type { Active, ClockState, Session } from "../shared/types";

const ACTIVE_KEY = "active";
const SESSIONS_KEY = "sessions";

export class ConflictError extends Error {}

export async function readState(kv: KVNamespace): Promise<ClockState> {
  const [active, sessions] = await Promise.all([
    kv.get<Active>(ACTIVE_KEY, "json"),
    kv.get<Session[]>(SESSIONS_KEY, "json"),
  ]);
  return { now: Date.now(), active, sessions: sessions ?? [] };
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

export class NotFoundError extends Error {}

export async function removeSession(kv: KVNamespace, id: string): Promise<ClockState> {
  const state = await readState(kv);
  const sessions = state.sessions.filter((s) => s.id !== id);
  if (sessions.length === state.sessions.length) throw new NotFoundError("clock-in not found");

  await kv.put(SESSIONS_KEY, JSON.stringify(sessions));
  return { ...state, sessions };
}
