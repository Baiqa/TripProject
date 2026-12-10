import { describe, expect, it } from "vitest";
import { memberActionErrorMessage } from "./errors";

describe("memberActionErrorMessage", () => {
  it("BR-09: explains non-zero balance", () => {
    expect(memberActionErrorMessage({ message: "balance not zero" })).toMatch(/нулевым/);
  });

  it("MEM-06: explains organizer cannot leave", () => {
    expect(memberActionErrorMessage({ message: "organizer cannot leave" })).toBe(
      "Организатор не может покинуть поездку",
    );
  });

  it("MEM-05: explains non-organizer attempt", () => {
    expect(memberActionErrorMessage({ message: "only organizer can manage members" })).toMatch(/организатор/);
  });

  it("MEM-05: falls back for unknown, empty and malformed errors", () => {
    const fallback = "Не удалось выполнить действие. Попробуйте ещё раз";
    expect(memberActionErrorMessage({ message: "something else" })).toBe(fallback);
    expect(memberActionErrorMessage(null)).toBe(fallback);
    expect(memberActionErrorMessage("oops")).toBe(fallback);
    expect(memberActionErrorMessage({ message: 42 })).toBe(fallback);
  });
});
