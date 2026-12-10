import { describe, expect, it } from "vitest";
import { newPasswordSchema, resetRequestSchema } from "./auth";

describe("resetRequestSchema", () => {
  it("AUTH-03: accepts a valid email", () => {
    expect(resetRequestSchema.safeParse({ email: "a@b.kz" }).success).toBe(true);
  });

  it("AUTH-03: rejects empty and malformed email", () => {
    expect(resetRequestSchema.safeParse({ email: "" }).success).toBe(false);
    expect(resetRequestSchema.safeParse({ email: "not-an-email" }).success).toBe(false);
  });
});

describe("newPasswordSchema", () => {
  it("AUTH-03: accepts matching passwords of 8+ chars", () => {
    expect(newPasswordSchema.safeParse({ password: "12345678", confirmPassword: "12345678" }).success).toBe(true);
  });

  it("AUTH-03: rejects password shorter than 8 chars (AUTH-01 rule)", () => {
    expect(newPasswordSchema.safeParse({ password: "1234567", confirmPassword: "1234567" }).success).toBe(false);
  });

  it("AUTH-03: rejects mismatched confirmation on confirmPassword field", () => {
    const result = newPasswordSchema.safeParse({ password: "12345678", confirmPassword: "87654321" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["confirmPassword"]);
  });
});
