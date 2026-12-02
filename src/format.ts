const pad = (n: number) => String(n).padStart(2, "0");

export function formatStopwatch(ms: number): string {
  const centis = Math.max(0, Math.floor(ms / 10));
  const cs = centis % 100;
  const s = Math.floor(centis / 100) % 60;
  const m = Math.floor(centis / 6000) % 60;
  const h = Math.floor(centis / 360000);
  const base = `${pad(m)}:${pad(s)}.${pad(cs)}`;
  return h > 0 ? `${h}:${base}` : base;
}

export function formatDuration(ms: number): string {
  const totalMinutes = Math.floor(ms / 60000);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m`;
  return `${Math.floor(ms / 1000)}s`;
}

export const formatTime = (epoch: number) =>
  new Date(epoch).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export const formatDay = (epoch: number) =>
  new Date(epoch).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric", year: "numeric" });
