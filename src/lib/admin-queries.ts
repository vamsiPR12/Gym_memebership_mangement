import { queryOptions, type QueryClient } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import type { AppRole } from "./auth-client";
import { addDays, gymToday } from "./dates";
import { displayStatus, latestMembership, type DisplayStatus, type MembershipRow } from "./member-status";

export type Person = {
  id: string; code: string; name: string; email: string | null; phone: string | null; joinedOn: string;
  isActive: boolean; roles: AppRole[]; membership: MembershipRow | null; status: DisplayStatus;
};

type RawMembership = { status: MembershipRow["status"]; start_date: string; end_date: string; membership_plans: { name: string } | null };
const toRows = (ms: RawMembership[]): MembershipRow[] =>
  ms.map((m) => ({ status: m.status, start_date: m.start_date, end_date: m.end_date, planName: m.membership_plans?.name ?? null }));

export const peopleQuery = queryOptions({
  queryKey: ["admin", "people"],
  queryFn: async (): Promise<Person[]> => {
    const [roles, profiles] = await Promise.all([
      supabase.from("user_roles").select("user_id, role"),
      supabase.from("profiles")
        .select("id, member_code, full_name, email, phone, joined_on, is_active, memberships(status, start_date, end_date, membership_plans(name))")
        .order("created_at", { ascending: false }),
    ]);
    if (roles.error) throw roles.error;
    if (profiles.error) throw profiles.error;
    const byUser = new Map<string, AppRole[]>();
    for (const r of roles.data) byUser.set(r.user_id, [...(byUser.get(r.user_id) ?? []), r.role]);
    return profiles.data.map((p) => {
      const rows = toRows(p.memberships as RawMembership[]);
      return {
        id: p.id, code: p.member_code, name: p.full_name || "(no name)", email: p.email, phone: p.phone, joinedOn: p.joined_on,
        isActive: p.is_active, roles: byUser.get(p.id) ?? [], membership: latestMembership(rows), status: displayStatus(p.is_active, rows),
      };
    });
  },
});

export const statsQuery = queryOptions({
  queryKey: ["admin", "stats"],
  queryFn: async () => {
    const today = gymToday();
    const monthStart = `${today.slice(0, 7)}-01`;
    const [members, active, expiring, pay] = await Promise.all([
      supabase.from("user_roles").select("id", { count: "exact", head: true }).eq("role", "member"),
      supabase.from("memberships").select("id", { count: "exact", head: true }).eq("status", "active"),
      supabase.from("memberships").select("id", { count: "exact", head: true }).eq("status", "active").gte("end_date", today).lte("end_date", addDays(today, 7)),
      supabase.from("payments").select("amount_paise").eq("status", "confirmed").gte("paid_on", monthStart),
    ]);
    for (const r of [members, active, expiring, pay]) if (r.error) throw r.error;
    return {
      members: members.count ?? 0, active: active.count ?? 0, expiring: expiring.count ?? 0,
      revenuePaise: (pay.data ?? []).reduce((s, p) => s + p.amount_paise, 0),
    };
  },
});

export const memberQuery = (id: string) => queryOptions({
  queryKey: ["admin", "member", id],
  queryFn: async () => {
    const [p, roles, pays] = await Promise.all([
      supabase.from("profiles").select("*, memberships(id, plan_id, status, start_date, end_date, membership_plans(name))").eq("id", id).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", id),
      supabase.from("payments").select("id, membership_id, amount_paise, paid_on, method, reference, notes, status").eq("member_id", id).order("paid_on", { ascending: false }).order("created_at", { ascending: false }).limit(50),
    ]);
    if (p.error) throw p.error;
    if (!p.data) throw notFound();
    if (roles.error) throw roles.error;
    if (pays.error) throw pays.error;
    const { memberships, ...profile } = p.data;
    const rows = (memberships as (RawMembership & { id: string; plan_id: string })[])
      .map((m) => ({ ...toRows([m])[0]!, id: m.id, planId: m.plan_id }))
      .sort((a, b) => b.end_date.localeCompare(a.end_date));
    return { profile, roles: roles.data.map((r) => r.role), memberships: rows, payments: pays.data, status: displayStatus(profile.is_active, rows) };
  },
});

export const activePlansQuery = queryOptions({
  queryKey: ["admin", "plans"],
  queryFn: async () => {
    const { data, error } = await supabase.from("membership_plans").select("id, name, duration_days, price_paise").eq("is_active", true).order("sort_order");
    if (error) throw error;
    return data;
  },
});

export const invalidateAdmin = (qc: QueryClient) => qc.invalidateQueries({ queryKey: ["admin"] });
