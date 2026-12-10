import { describe, expect, it } from "vitest";
import { itineraryItemSchema, makeSegmentSchema } from "./itinerary";

const segmentSchema = makeSegmentSchema("2026-06-01", "2026-06-08");

const validSegment = {
  title: "Стамбул",
  place: "Стамбул, Турция",
  startDate: "2026-06-01",
  endDate: "2026-06-04",
  memberIds: ["u1", "u2"],
};

describe("makeSegmentSchema", () => {
  it("SEG-01: accepts a segment within trip dates", () => {
    expect(segmentSchema.safeParse(validSegment).success).toBe(true);
  });

  it("SEG-01: accepts a one-day segment on the trip boundaries", () => {
    expect(segmentSchema.safeParse({ ...validSegment, startDate: "2026-06-08", endDate: "2026-06-08" }).success).toBe(
      true,
    );
  });

  it("SEG-01: rejects a segment outside trip dates", () => {
    const result = segmentSchema.safeParse({ ...validSegment, startDate: "2026-05-31" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(["startDate"]);
  });

  it("SEG-01: rejects end date before start date", () => {
    const result = segmentSchema.safeParse({ ...validSegment, startDate: "2026-06-04", endDate: "2026-06-02" });
    expect(result.success).toBe(false);
    expect(result.error?.issues.some((i) => i.path[0] === "endDate")).toBe(true);
  });

  it("SEG-02: rejects a segment without members", () => {
    expect(segmentSchema.safeParse({ ...validSegment, memberIds: [] }).success).toBe(false);
  });

  it("SEG-01: rejects blank title and place", () => {
    const result = segmentSchema.safeParse({ ...validSegment, title: "   ", place: "" });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((i) => i.path[0])).toEqual(expect.arrayContaining(["title", "place"]));
  });

  it("SEG-01: rejects too long title", () => {
    expect(segmentSchema.safeParse({ ...validSegment, title: "a".repeat(101) }).success).toBe(false);
  });
});

const validItem = {
  type: "flight" as const,
  title: "Алматы — Стамбул",
  startsAt: "2026-06-01T08:00",
  endsAt: "2026-06-01T13:10",
  place: "ALA",
  bookingUrl: "",
  note: "",
  segmentId: "none",
};

describe("itineraryItemSchema", () => {
  it("ITEM-01: accepts a valid item", () => {
    expect(itineraryItemSchema.safeParse(validItem).success).toBe(true);
  });

  it("ITEM-01: end time is optional", () => {
    expect(itineraryItemSchema.safeParse({ ...validItem, endsAt: "" }).success).toBe(true);
  });

  it("ITEM-01: rejects end before start", () => {
    const result = itineraryItemSchema.safeParse({ ...validItem, endsAt: "2026-06-01T07:00" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(["endsAt"]);
  });

  it("ITEM-01: rejects missing start and title", () => {
    const result = itineraryItemSchema.safeParse({ ...validItem, startsAt: "", title: "" });
    expect(result.success).toBe(false);
  });

  it("ITEM-01: rejects unknown type", () => {
    expect(itineraryItemSchema.safeParse({ ...validItem, type: "boat" }).success).toBe(false);
  });

  it("ITEM-01: validates booking url", () => {
    expect(itineraryItemSchema.safeParse({ ...validItem, bookingUrl: "not a url" }).success).toBe(false);
    expect(itineraryItemSchema.safeParse({ ...validItem, bookingUrl: "https://booking.example/123" }).success).toBe(
      true,
    );
  });
});
