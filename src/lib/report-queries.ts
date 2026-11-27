import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { addDays, gymToday } from "./dates";
import { lastMonths } from "./reports";

export const reportsQuery = queryOptions({
  queryKey: ["admin", "reports"],
  queryFn: async () => {
    const today = gymToday();
    const months = lastMonths(today, 6);
    const [pays, expiring, joins] = await Promise.all([
      supabase.from("payments").select("amount_paise, paid_on, method, status, reference, profiles!payments_member_id_fkey(full_name, member_code)")
        .gte("paid_on", `${months[0]}-01`).order("paid_on", { ascending: false }),
      supabase.from("memberships").select("id, end_date, member_id, profiles(full_name, member_code, phone), membership_plans(name)")
        .eq("status", "active").gte("end_date", today).lte("end_date", addDays(today, 14)).order("end_date"),
      supabase.from("profiles").select("joined_on").gte("joined_on", `${months[0]}-01`),
    ]);
    for (const r of [pays, expiring, joins]) if (r.error) throw r.error;
    return { today, months, payments: pays.data ?? [], expiring: expiring.data ?? [], joins: (joins.data ?? []).map((j) => j.joined_on) };
  },
});
