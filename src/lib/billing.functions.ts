import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assignMembershipSchema, membershipEndDate, recordPaymentSchema, voidPaymentSchema } from "./billing";
import { assertAdmin } from "./members.server";
import { audit, insertPayment, refreshStatuses } from "./billing.server";

export const assignMembership = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => assignMembershipSchema.parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const db = context.supabase;
    const { data: plan } = await db.from("membership_plans").select("id, name, duration_days, is_active").eq("id", data.planId).maybeSingle();
    if (!plan || !plan.is_active) return { ok: false as const, error: "That plan isn't available." };
    const endDate = membershipEndDate(data.startDate, plan.duration_days);
    const { data: ms, error } = await db.from("memberships").insert({
      member_id: data.memberId, plan_id: plan.id, start_date: data.startDate, end_date: endDate, status: "pending", created_by: context.userId,
    }).select("id").single();
    if (error) { console.error(error); return { ok: false as const, error: "Could not assign the membership." }; }
    await audit(context.userId, "membership.create", "membership", ms.id, { member_id: data.memberId, plan: plan.name, start_date: data.startDate, end_date: endDate });
    if (data.recordPayment && data.payment) {
      const pay = await insertPayment(db, context.userId, data.memberId, ms.id, plan.id, data.payment);
      if (!pay.ok) {
        await refreshStatuses();
        return { ok: false as const, error: `Membership saved as pending, but ${pay.error.toLowerCase()} Record it from the Payments list.` };
      }
      await audit(context.userId, "payment.create", "payment", pay.id, { membership_id: ms.id, ...data.payment, reference: pay.reference });
    }
    await refreshStatuses();
    return { ok: true as const };
  });

export const recordPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => recordPaymentSchema.parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { data: ms } = await context.supabase.from("memberships").select("id, member_id, plan_id").eq("id", data.membershipId).maybeSingle();
    if (!ms) return { ok: false as const, error: "Membership not found." };
    const { membershipId, ...p } = data;
    const pay = await insertPayment(context.supabase, context.userId, ms.member_id, ms.id, ms.plan_id, p);
    if (!pay.ok) return pay;
    await audit(context.userId, "payment.create", "payment", pay.id, { membership_id: membershipId, ...p, reference: pay.reference });
    await refreshStatuses();
    return { ok: true as const };
  });

export const voidPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => voidPaymentSchema.parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const db = context.supabase;
    const { data: pay } = await db.from("payments").select("id, status, notes, membership_id").eq("id", data.paymentId).maybeSingle();
    if (!pay) return { ok: false as const, error: "Payment not found." };
    if (pay.status === "voided") return { ok: false as const, error: "This payment is already voided." };
    // The update trigger writes the audit record with before/after.
    const notes = [pay.notes, `Voided: ${data.reason}`].filter(Boolean).join(" · ");
    const { error } = await db.from("payments").update({ status: "voided", notes }).eq("id", pay.id);
    if (error) { console.error(error); return { ok: false as const, error: "Could not void the payment." }; }
    if (pay.membership_id) {
      // A membership with no confirmed payment left goes back to pending: access must never outlive payment.
      const { count } = await db.from("payments").select("id", { count: "exact", head: true }).eq("membership_id", pay.membership_id).eq("status", "confirmed");
      if ((count ?? 0) === 0) await db.from("memberships").update({ status: "pending" }).eq("id", pay.membership_id).eq("status", "active");
    }
    return { ok: true as const };
  });
