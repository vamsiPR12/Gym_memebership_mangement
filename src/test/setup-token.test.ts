import { describe, expect, it } from "vitest";
import { setupTokenOk } from "@/lib/setup-token";

describe("first-admin setup code", () => {
  const token = "a-long-setup-code-123";
  it("accepts only the configured code", () => {
    expect(setupTokenOk(token, token)).toBe(true);
    expect(setupTokenOk(token, "wrong")).toBe(false);
  });
  it("stays closed when no code, or a short one, is configured", () => {
    expect(setupTokenOk(undefined, "")).toBe(false);
    expect(setupTokenOk("", "")).toBe(false);
    expect(setupTokenOk("short", "short")).toBe(false);
  });
});
