import { describe, expect, it } from "vitest";
import type { Session } from "../shared/types";
import { NotFoundError, removeSession } from "./store";

function fakeKv(initial: Record<string, unknown>): KVNamespace {
  const data = new Map(Object.entries(initial).map(([k, v]) => [k, JSON.stringify(v)]));
  return {
    get: async (key: string) => (data.has(key) ? JSON.parse(data.get(key)!) : null),
    put: async (key: string, value: string) => void data.set(key, value),
    delete: async (key: string) => void data.delete(key),
  } as unknown as KVNamespace;
}

const sessions: Session[] = [
  { id: "a", start: 3, end: 4 },
  { id: "b", start: 1, end: 2 },
];

describe("removeSession", () => {
  it("removes only the matching session and persists it", async () => {
    const kv = fakeKv({ sessions });
    const state = await removeSession(kv, "a");
    expect(state.sessions.map((s) => s.id)).toEqual(["b"]);
    expect(await kv.get("sessions", "json")).toEqual([sessions[1]]);
  });

  it("leaves a running clock-in alone", async () => {
    const kv = fakeKv({ sessions, active: { start: 9 } });
    const state = await removeSession(kv, "b");
    expect(state.active).toEqual({ start: 9 });
  });

  it("throws NotFoundError for an unknown id", async () => {
    const kv = fakeKv({ sessions });
    await expect(removeSession(kv, "zzz")).rejects.toBeInstanceOf(NotFoundError);
    expect(await kv.get("sessions", "json")).toEqual(sessions);
  });
});
