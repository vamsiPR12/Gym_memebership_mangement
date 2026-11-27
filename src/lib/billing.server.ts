import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { rupeesToPaise } from "./billing";

type Db = SupabaseClient<Database>;
export type PaymentInput = { amountRupees: number; paidOn: string; method: "cash" | "upi" | "card" | "bank_transfer"; reference: string; notes: string };

const makeReference = (paidOn: string) =>
  `PAY-${paidOn.replaceAll("-", "")}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;

/** Insert one confirmed payment as the caller (RLS checks the recorder). */
export async function insertPayment(db: Db, actorId: string, memberId: string, membershipId: string, planId: string, p: PaymentInput) {
  const reference = p.reference || makeReference(p.paidOn);
  const { data, error } = await db.from("payments").insert({
    member_id: memberId, membership_id: membershipId, plan_id: planId, amount_paise: rupeesToPaise(p.amountRupees)!,
    paid_on: p.paidOn, method: p.method, reference, notes: p.notes || null, recorded_by: actorId,
  }).select("id").single();
  if (error) {
    console.error(error);
    return { ok: false as const, error: error.code === "23505" ? "That payment reference is already used." : "Could not record the payment." };
  }
  return { ok: true as const, id: data.id, reference };
}

/** Single source of status rules: activates pending memberships only when a confirmed payment exists. */
export async function refreshStatuses() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.rpc("refresh_membership_statuses");
  if (error) console.error(error);
}

export async function audit(actorId: string, action: string, entity: string, entityId: string, after: Record<string, unknown>, before?: unknown) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.from("audit_logs").insert({ actor_id: actorId, action, entity, entity_id: entityId, after: after as never, before: (before ?? null) as never });
  if (error) console.error(error);
}
