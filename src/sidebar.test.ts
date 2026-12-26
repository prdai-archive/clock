import { describe, expect, it } from "vitest";
import { groupByDay } from "./Sidebar";

const at = (y: number, m: number, d: number, h = 0, min = 0) => new Date(y, m - 1, d, h, min).getTime();

describe("groupByDay", () => {
  it("groups sessions by local day and totals their durations", () => {
    const groups = groupByDay([
      { id: "1", start: at(2026, 12, 26, 21, 10), end: at(2026, 12, 26, 21, 19) },
      { id: "2", start: at(2026, 12, 26, 20, 57), end: at(2026, 12, 26, 21, 10) },
      { id: "3", start: at(2026, 12, 25, 15, 16), end: at(2026, 12, 25, 15, 45) },
    ]);

    expect(groups).toHaveLength(2);
    expect(groups[0].items.map((s) => s.id)).toEqual(["1", "2"]);
    expect(groups[0].total).toBe(22 * 60_000);
    expect(groups[0].active).toBeNull();
    expect(groups[1].items.map((s) => s.id)).toEqual(["3"]);
    expect(groups[1].total).toBe(29 * 60_000);
  });

  it("folds an active session into today's existing group", () => {
    const active = { start: at(2026, 12, 26, 21, 24) };
    const groups = groupByDay(
      [{ id: "1", start: at(2026, 12, 26, 21, 10), end: at(2026, 12, 26, 21, 19) }],
      active,
    );

    expect(groups).toHaveLength(1);
    expect(groups[0].active).toEqual(active);
    expect(groups[0].items).toHaveLength(1);
  });

  it("creates a top group when the active session is the first of the day", () => {
    const active = { start: at(2026, 12, 26, 9, 0) };
    const groups = groupByDay(
      [{ id: "1", start: at(2026, 12, 25, 15, 16), end: at(2026, 12, 25, 15, 45) }],
      active,
    );

    expect(groups).toHaveLength(2);
    expect(groups[0].active).toEqual(active);
    expect(groups[0].items).toEqual([]);
    expect(groups[0].total).toBe(0);
    expect(groups[1].active).toBeNull();
  });

  it("returns an empty list when there are no sessions or active clock-in", () => {
    expect(groupByDay([])).toEqual([]);
  });
});
