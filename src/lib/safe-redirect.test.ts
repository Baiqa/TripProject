import { describe, expect, it } from "vitest";
import { safeRedirectPath } from "./safe-redirect";

describe("safeRedirectPath", () => {
  it("AUTH-03: keeps relative in-app paths", () => {
    expect(safeRedirectPath("/reset-password/update")).toBe("/reset-password/update");
    expect(safeRedirectPath("/trips/1?tab=x")).toBe("/trips/1?tab=x");
  });

  it("AUTH-03: falls back for empty input", () => {
    expect(safeRedirectPath(null)).toBe("/trips");
    expect(safeRedirectPath(undefined)).toBe("/trips");
    expect(safeRedirectPath("")).toBe("/trips");
  });

  it("AUTH-03: rejects absolute and protocol-relative URLs (open redirect)", () => {
    expect(safeRedirectPath("https://evil.example")).toBe("/trips");
    expect(safeRedirectPath("//evil.example")).toBe("/trips");
    expect(safeRedirectPath("/\\evil.example")).toBe("/trips");
    expect(safeRedirectPath("javascript:alert(1)")).toBe("/trips");
  });

  it("AUTH-03: uses custom fallback", () => {
    expect(safeRedirectPath("http://x", "/login")).toBe("/login");
  });
});
