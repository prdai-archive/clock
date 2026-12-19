import type { QuoteInput } from "../shared/quotes";
import type { ClockState } from "../shared/types";

export type ClockAction = "start" | "stop";

export class UnauthorizedError extends Error {}

async function request(path: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(path, init);
  if (res.status === 401) throw new UnauthorizedError("wrong password");
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `request failed: ${res.status}`);
  }
  return res;
}

const authHeader = (password: string) => ({ Authorization: `Bearer ${password}` });

export async function fetchState(): Promise<ClockState> {
  const res = await request("/api/state");
  return res.json();
}

export async function runAction(action: ClockAction, password: string): Promise<ClockState> {
  const res = await request(`/api/clock/${action}`, { method: "POST", headers: authHeader(password) });
  return res.json();
}

export async function verifyPassword(password: string): Promise<void> {
  await request("/api/auth", { method: "POST", headers: authHeader(password) });
}

export async function addQuote(input: QuoteInput, password: string): Promise<ClockState> {
  const res = await request("/api/quotes", {
    method: "POST",
    headers: { ...authHeader(password), "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return res.json();
}

export async function deleteQuote(id: string, password: string): Promise<ClockState> {
  const res = await request(`/api/quotes/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: authHeader(password),
  });
  return res.json();
}
