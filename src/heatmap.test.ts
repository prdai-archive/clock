import { describe, expect, it } from "vitest";
import { buildCalendar, dailyTotals, dayKey, levelFor } from "./heatmap";

const HOUR = 3_600_000;
const at = (y: number, m: number, d: number, h = 0, min = 0) => new Date(y, m - 1, d, h, min).getTime();

describe("dayKey", () => {
  it("uses the local calendar date", () => {
    expect(dayKey(at(2026, 3, 7, 23, 59))).toBe("2026-03-07");
  });
});

describe("dailyTotals", () => {
  it("sums sessions on the same day", () => {
    const totals = dailyTotals(
      [
        { id: "a", start: at(2026, 12, 1, 9), end: at(2026, 12, 1, 11) },
        { id: "b", start: at(2026, 12, 1, 13), end: at(2026, 12, 1, 14) },
      ],
      null,
      at(2026, 12, 2),
    );
    expect(totals.get("2026-12-01")).toBe(3 * HOUR);
  });

  it("splits a session that crosses midnight", () => {
    const totals = dailyTotals([{ id: "a", start: at(2026, 12, 1, 22), end: at(2026, 12, 2, 1) }], null, at(2026, 12, 3));
    expect(totals.get("2026-12-01")).toBe(2 * HOUR);
    expect(totals.get("2026-12-02")).toBe(1 * HOUR);
  });

  it("counts the running session up to now", () => {
    const totals = dailyTotals([], { start: at(2026, 12, 5, 8) }, at(2026, 12, 5, 10, 30));
    expect(totals.get("2026-12-05")).toBe(2.5 * HOUR);
  });

  it("ignores sessions with no length", () => {
    const totals = dailyTotals([{ id: "a", start: at(2026, 12, 1, 9), end: at(2026, 12, 1, 9) }], null, at(2026, 12, 2));
    expect(totals.size).toBe(0);
  });
});

describe("levelFor", () => {
  it("maps hours to five shades", () => {
    expect(levelFor(0)).toBe(0);
    expect(levelFor(10 * 60_000)).toBe(1);
    expect(levelFor(1 * HOUR)).toBe(2);
    expect(levelFor(3 * HOUR)).toBe(3);
    expect(levelFor(6 * HOUR)).toBe(4);
  });
});

describe("buildCalendar", () => {
  it("returns whole weeks ending in the week of today", () => {
    const today = at(2026, 12, 19, 15); // a Saturday
    const weeks = buildCalendar(new Map([["2026-12-18", 2 * HOUR]]), today, 4);

    expect(weeks).toHaveLength(4);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
    expect(weeks[0][0].key).toBe("2026-11-22"); // a Sunday
    const last = weeks[3];
    expect(last[6].key).toBe("2026-12-19");
    expect(last[5]).toMatchObject({ key: "2026-12-18", ms: 2 * HOUR, level: 2, future: false });
  });

  it("marks days after today as future", () => {
    const today = at(2026, 12, 16, 12); // a Wednesday
    const last = buildCalendar(new Map(), today, 1)[0];
    expect(last.map((d) => d.future)).toEqual([false, false, false, false, true, true, true]);
  });
});
