import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const myMembershipQuery = (userId: string) => queryOptions({
  queryKey: ["portal", "membership", userId],
  queryFn: async () => {
    const [ms, pays, coach] = await Promise.all([
      supabase.from("memberships").select("id, status, start_date, end_date, membership_plans(name)").eq("member_id", userId).order("end_date", { ascending: false }).limit(5),
      supabase.from("payments").select("id, amount_paise, paid_on, method, reference, status").eq("member_id", userId).order("paid_on", { ascending: false }).limit(20),
      supabase.from("trainer_assignments").select("trainers(specialization, profiles(full_name))").eq("member_id", userId).maybeSingle(),
    ]);
    if (ms.error) throw ms.error;
    if (pays.error) throw pays.error;
    const t = coach.data?.trainers as { specialization: string | null; profiles: { full_name: string | null } | null } | null | undefined;
    return {
      memberships: ms.data.map((m) => ({ ...m, planName: (m.membership_plans as { name: string } | null)?.name ?? "Plan" })),
      payments: pays.data,
      trainer: t ? { name: t.profiles?.full_name || "Your trainer", specialization: t.specialization } : null,
    };
  },
});
