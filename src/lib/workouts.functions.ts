import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { workoutPlanSchema } from "./workout-schema";
import { assertAdmin } from "./members.server";
import { audit } from "./billing.server";

/** Saving replaces the member's active plan with a new version; the old one is kept inactive so completion history survives. */
export const saveWorkoutPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => workoutPlanSchema.parse(d))
  .handler(async ({ data, context }) => {
    const db = context.supabase; // RLS: admins, or the member's assigned trainer
    const { data: trainer } = await db.from("trainers").select("id").eq("profile_id", context.userId).maybeSingle();
    const { data: plan, error } = await db.from("workout_plans").insert({
      name: data.name, description: data.description || null, member_id: data.memberId, trainer_id: trainer?.id ?? null, created_by: context.userId,
    }).select("id").single();
    if (error) { console.error(error); return { ok: false as const, error: "You can't edit this member's plan." }; }
    const fail = async (e: unknown) => {
      console.error(e);
      await db.from("workout_plans").delete().eq("id", plan.id);
      return { ok: false as const, error: "Could not save the plan." };
    };
    for (const [i, day] of data.days.entries()) {
      const { data: d, error: dErr } = await db.from("workout_days").insert({ plan_id: plan.id, day_label: day.label, sort_order: i }).select("id").single();
      if (dErr) return fail(dErr);
      const { error: eErr } = await db.from("exercises").insert(day.exercises.map((e, j) => ({
        day_id: d.id, name: e.name, sets: e.sets, reps: e.reps, rest_seconds: e.restSeconds, instructions: e.instructions || null, sort_order: j,
      })));
      if (eErr) return fail(eErr);
    }
    await db.from("workout_plans").update({ is_active: false }).eq("member_id", data.memberId).eq("is_active", true).neq("id", plan.id);
    await audit(context.userId, "workout_plan.save", "workout_plan", plan.id, { member_id: data.memberId, name: data.name, days: data.days.length });
    return { ok: true as const };
  });

export const assignTrainer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ memberId: z.string().uuid(), trainerId: z.string().uuid().nullable() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const db = context.supabase;
    const { error } = data.trainerId
      ? await db.from("trainer_assignments").upsert({ member_id: data.memberId, trainer_id: data.trainerId, assigned_at: new Date().toISOString() })
      : await db.from("trainer_assignments").delete().eq("member_id", data.memberId);
    if (error) { console.error(error); return { ok: false as const, error: "Could not update the trainer." }; }
    await audit(context.userId, "trainer.assign", "profile", data.memberId, { trainer_id: data.trainerId });
    return { ok: true as const };
  });
