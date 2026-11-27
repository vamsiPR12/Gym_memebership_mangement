import { describe, expect, it } from "vitest";
import { displayStatus, type MembershipRow } from "@/lib/member-status";

const row = (status: MembershipRow["status"], end_date: string): MembershipRow => ({ status, start_date: "2026-01-01", end_date, planName: null });

describe("member display status", () => {
  it("is 'none' without memberships", () => expect(displayStatus(true, [])).toBe("none"));
  it("uses the membership with the latest end date", () =>
    expect(displayStatus(true, [row("expired", "2026-03-01"), row("active", "2026-12-01")])).toBe("active"));
  it("deactivated accounts show inactive regardless of membership", () =>
    expect(displayStatus(false, [row("active", "2026-12-01")])).toBe("inactive"));
});
