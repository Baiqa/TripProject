import { describe, expect, it } from "vitest";
import { avatarTone, getInitials } from "./initials";

describe("getInitials", () => {
  it("takes first letters of the first two words", () => {
    expect(getInitials("Дана Ахметова")).toBe("ДА");
  });

  it("takes two letters of a single word", () => {
    expect(getInitials("алибек")).toBe("АЛ");
  });

  it("ignores extra whitespace", () => {
    expect(getInitials("  Ivan   Petrov  Jr ")).toBe("IP");
  });

  it("returns a placeholder for empty input", () => {
    expect(getInitials("")).toBe("?");
    expect(getInitials("   ")).toBe("?");
    expect(getInitials(null)).toBe("?");
  });
});

describe("avatarTone", () => {
  it("is stable for the same seed and within range", () => {
    const tone = avatarTone("2f1c0b7e-1111-4a3c-9a0e-000000000001");
    expect(tone).toBe(avatarTone("2f1c0b7e-1111-4a3c-9a0e-000000000001"));
    expect(tone).toBeGreaterThanOrEqual(0);
    expect(tone).toBeLessThan(6);
  });
});
