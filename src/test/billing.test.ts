import { describe, expect, it } from "vitest";
import { membershipEndDate, renewalStartDate, rupeesToPaise } from "@/lib/billing";

describe("membership dates", () => {
  it("a 30-day plan from 1 Jan ends on 30 Jan", () => expect(membershipEndDate("2026-01-01", 30)).toBe("2026-01-30"));
  it("renewal starts the day after the current plan ends", () => expect(renewalStartDate("2026-01-10", "2026-01-30")).toBe("2026-01-31"));
  it("renewal after a lapsed plan starts today", () => expect(renewalStartDate("2026-03-01", "2026-01-30")).toBe("2026-03-01"));
});

describe("amounts in paise", () => {
  it("₹1,500 is 150000 paise", () => expect(rupeesToPaise(1500)).toBe(150000));
  it("rejects zero and fractions of a paisa", () => {
    expect(rupeesToPaise(0)).toBeNull();
    expect(rupeesToPaise(10.005)).toBeNull();
  });
});
