import { describe, expect, it } from "vitest";
import { summarizeByCategory } from "@/lib/money";

const sumPercent = (rows: { percent: number }[]) => rows.reduce((s, r) => s + r.percent, 0);

describe("summarizeByCategory", () => {
  it("TRIP-05: groups expenses by category and sorts by total descending", () => {
    const result = summarizeByCategory([
      { category: "food", amountBaseMinor: 1000 },
      { category: "transport", amountBaseMinor: 3000 },
      { category: "food", amountBaseMinor: 1000 },
    ]);
    expect(result).toEqual([
      { category: "transport", totalMinor: 3000, percent: 60 },
      { category: "food", totalMinor: 2000, percent: 40 },
    ]);
  });

  it("TRIP-05: a single category gets 100 %", () => {
    expect(summarizeByCategory([{ category: "other", amountBaseMinor: 1 }])).toEqual([
      { category: "other", totalMinor: 1, percent: 100 },
    ]);
  });

  it("TRIP-05: percents always sum to exactly 100 (1 minor unit on three categories)", () => {
    const result = summarizeByCategory([
      { category: "a", amountBaseMinor: 1 },
      { category: "b", amountBaseMinor: 1 },
      { category: "c", amountBaseMinor: 1 },
    ]);
    expect(result.map((r) => r.percent)).toEqual([34, 33, 33]);
    expect(sumPercent(result)).toBe(100);
  });

  it("TRIP-05: gives the leftover percent to the largest remainder", () => {
    const result = summarizeByCategory([
      { category: "a", amountBaseMinor: 6650 },
      { category: "b", amountBaseMinor: 2680 },
      { category: "c", amountBaseMinor: 670 },
    ]);
    // 66.5 / 26.8 / 6.7 → floors 66/26/6, two leftover points go to b (.8) and c (.7)
    expect(result.map((r) => r.percent)).toEqual([66, 27, 7]);
  });

  it("TRIP-05: is deterministic for the same input in different order", () => {
    const a = summarizeByCategory([
      { category: "x", amountBaseMinor: 5 },
      { category: "y", amountBaseMinor: 5 },
    ]);
    const b = summarizeByCategory([
      { category: "y", amountBaseMinor: 5 },
      { category: "x", amountBaseMinor: 5 },
    ]);
    expect(a).toEqual(b);
    expect(a.map((r) => r.category)).toEqual(["x", "y"]);
  });

  it("TRIP-05: handles very large sums without precision loss", () => {
    const result = summarizeByCategory([
      { category: "a", amountBaseMinor: 9_000_000_000_000_000 },
      { category: "b", amountBaseMinor: 7 },
    ]);
    expect(result[0]).toEqual({ category: "a", totalMinor: 9_000_000_000_000_000, percent: 100 });
    expect(result[1].percent).toBe(0);
  });

  it("TRIP-05: returns an empty list when there are no expenses or all are zero", () => {
    expect(summarizeByCategory([])).toEqual([]);
    expect(summarizeByCategory([{ category: "food", amountBaseMinor: 0 }])).toEqual([]);
  });

  it("TRIP-05: rejects negative or fractional amounts", () => {
    expect(() => summarizeByCategory([{ category: "food", amountBaseMinor: -1 }])).toThrow(/non-negative integer/);
    expect(() => summarizeByCategory([{ category: "food", amountBaseMinor: 1.5 }])).toThrow(/non-negative integer/);
  });
});
