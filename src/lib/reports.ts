export type PaymentLite = { amount_paise: number; paid_on: string; method: string; status: string };

/** Last `n` months (YYYY-MM, oldest first) ending at the month of `today`. */
export const lastMonths = (today: string, n: number) => {
  const y = Number(today.slice(0, 4)), m = Number(today.slice(5, 7));
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 1 - (n - 1 - i), 1));
    return d.toISOString().slice(0, 7);
  });
};

/** Confirmed revenue per month in paise; voided payments never count. */
export const revenueByMonth = (pays: PaymentLite[], months: string[]) => {
  const totals = new Map(months.map((k) => [k, 0]));
  for (const p of pays) {
    const k = p.paid_on.slice(0, 7);
    if (p.status === "confirmed" && totals.has(k)) totals.set(k, (totals.get(k) ?? 0) + p.amount_paise);
  }
  return months.map((month) => ({ month, paise: totals.get(month) ?? 0 }));
};

export const revenueByMethod = (pays: PaymentLite[], month: string) => {
  const t: Record<string, number> = {};
  for (const p of pays) if (p.status === "confirmed" && p.paid_on.startsWith(month)) t[p.method] = (t[p.method] ?? 0) + p.amount_paise;
  return t;
};

// A leading = + - @ (or tab/CR) would run as a formula in a spreadsheet; an apostrophe makes it plain text.
const csvCell = (v: unknown) => {
  const raw = String(v ?? "");
  const s = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};
export const toCsv = (rows: Record<string, unknown>[], cols: string[]) =>
  [cols.join(","), ...rows.map((r) => cols.map((c) => csvCell(r[c])).join(","))].join("\n");
