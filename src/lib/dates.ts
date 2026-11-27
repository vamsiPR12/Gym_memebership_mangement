import { gymConfig } from "./config";

/** Today's date (YYYY-MM-DD) in the gym's timezone. */
export const gymToday = (now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: gymConfig.timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

export const addDays = (iso: string, days: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

export const fmtDate = (iso: string | null | undefined) =>
  iso ? new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "—";
