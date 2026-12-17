import { describe, expect, it } from "vitest";
import { daysWord, formatTripProgress, getTripProgress, localToday } from "@/lib/trips/trip-progress";

describe("getTripProgress", () => {
  it("TRIP-05: counts days until an upcoming trip", () => {
    expect(getTripProgress("2026-12-20", "2026-12-25", "2026-12-17")).toEqual({ kind: "upcoming", daysUntilStart: 3 });
  });

  it("TRIP-05: the first day of the trip is day 1", () => {
    expect(getTripProgress("2026-12-20", "2026-12-25", "2026-12-20")).toEqual({ kind: "ongoing", day: 1, totalDays: 6 });
  });

  it("TRIP-05: the last day of the trip is still ongoing", () => {
    expect(getTripProgress("2026-12-20", "2026-12-25", "2026-12-25")).toEqual({ kind: "ongoing", day: 6, totalDays: 6 });
  });

  it("TRIP-05: a one-day trip is day 1 of 1", () => {
    expect(getTripProgress("2026-12-20", "2026-12-20", "2026-12-20")).toEqual({ kind: "ongoing", day: 1, totalDays: 1 });
  });

  it("TRIP-05: a trip is finished the day after it ends", () => {
    expect(getTripProgress("2026-12-09", "2026-12-14", "2026-12-15")).toEqual({ kind: "finished" });
  });

  it("TRIP-05: counts across month and year boundaries and ignores DST", () => {
    expect(getTripProgress("2027-01-02", "2027-01-05", "2026-12-30")).toEqual({ kind: "upcoming", daysUntilStart: 3 });
    expect(getTripProgress("2027-03-27", "2027-04-02", "2027-03-29")).toEqual({ kind: "ongoing", day: 3, totalDays: 7 });
  });

  it("rejects invalid dates and an end before the start", () => {
    expect(() => getTripProgress("2026-12-20", "2026-12-25", "17.12.2026")).toThrow(/Invalid date/);
    expect(() => getTripProgress("2026-12-25", "2026-12-20", "2026-12-17")).toThrow(/endDate/);
  });
});

describe("formatTripProgress", () => {
  it("TRIP-05: formats each status in Russian", () => {
    expect(formatTripProgress({ kind: "upcoming", daysUntilStart: 1 })).toBe("Поездка начнётся завтра");
    expect(formatTripProgress({ kind: "upcoming", daysUntilStart: 5 })).toBe("До поездки 5 дней");
    expect(formatTripProgress({ kind: "upcoming", daysUntilStart: 22 })).toBe("До поездки 22 дня");
    expect(formatTripProgress({ kind: "ongoing", day: 3, totalDays: 6 })).toBe("Идёт день 3 из 6");
    expect(formatTripProgress({ kind: "finished" })).toBe("Поездка завершена");
  });
});

describe("daysWord", () => {
  it("declines the word «день» by count", () => {
    expect([1, 2, 4, 5, 11, 12, 14, 21, 22, 25, 101, 111].map(daysWord)).toEqual([
      "день", "дня", "дня", "дней", "дней", "дней", "дней", "день", "дня", "дней", "день", "дней",
    ]);
  });
});

describe("localToday", () => {
  it("formats a local date as YYYY-MM-DD", () => {
    expect(localToday(new Date(2027, 0, 5, 23, 59))).toBe("2027-01-05");
  });
});
