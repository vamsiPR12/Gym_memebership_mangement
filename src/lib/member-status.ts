export type MembershipRow = { status: "active" | "expired" | "pending" | "cancelled"; start_date: string; end_date: string; planName: string | null };
export type DisplayStatus = "active" | "expired" | "pending" | "cancelled" | "none" | "inactive";

/** Latest membership by end date decides the shown status; a deactivated account always shows inactive. */
export function latestMembership(rows: MembershipRow[]): MembershipRow | null {
  return rows.reduce<MembershipRow | null>((best, r) => (!best || r.end_date > best.end_date ? r : best), null);
}

export function displayStatus(isActive: boolean, rows: MembershipRow[]): DisplayStatus {
  if (!isActive) return "inactive";
  return latestMembership(rows)?.status ?? "none";
}
