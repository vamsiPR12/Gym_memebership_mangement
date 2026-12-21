import { describe, expect, it } from "vitest";
import { lastMonths, revenueByMethod, revenueByMonth, toCsv } from "@/lib/reports";

const pays = [
  { amount_paise: 150000, paid_on: "2026-11-02", method: "cash", status: "confirmed" },
  { amount_paise: 420000, paid_on: "2026-11-10", method: "upi", status: "confirmed" },
  { amount_paise: 999900, paid_on: "2026-11-11", method: "upi", status: "voided" },
  { amount_paise: 150000, paid_on: "2026-10-05", method: "cash", status: "confirmed" },
];

describe("reports", () => {
  it("lists months across a year boundary", () => expect(lastMonths("2026-02-15", 3)).toEqual(["2025-12", "2026-01", "2026-02"]));
  it("monthly revenue excludes voided payments", () =>
    expect(revenueByMonth(pays, ["2026-10", "2026-11"])).toEqual([{ month: "2026-10", paise: 150000 }, { month: "2026-11", paise: 570000 }]));
  it("splits a month's revenue by method", () => expect(revenueByMethod(pays, "2026-11")).toEqual({ cash: 150000, upi: 420000 }));
  it("exported cells never start a spreadsheet formula", () =>
    expect(toCsv([{ a: "=HYPERLINK(1)", b: "+1", c: "-2", d: "@x", e: "Asha" }], ["a", "b", "c", "d", "e"])).toBe("a,b,c,d,e\n'=HYPERLINK(1),'+1,'-2,'@x,Asha"));
  it("quotes CSV cells with commas", () => expect(toCsv([{ a: "x,y" }], ["a"])).toBe('a\n"x,y"'));
});
