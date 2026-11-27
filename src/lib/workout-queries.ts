import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { gymToday } from "./dates";

export type Exercise = { id: string; name: string; sets: number; reps: string; rest_seconds: number; instructions: string | null; sort_order: number };
export type WorkoutDay = { id: string; day_label: string; sort_order: number; exercises: Exercise[] };
export type WorkoutPlan = { id: string; name: string; description: string | null; updated_at: string; workout_days: WorkoutDay[] };

const sortPlan = (p: WorkoutPlan): WorkoutPlan => ({
  ...p,
  workout_days: [...p.workout_days].sort((a, b) => a.sort_order - b.sort_order)
    .map((d) => ({ ...d, exercises: [...d.exercises].sort((a, b) => a.sort_order - b.sort_order) })),
});

export const activePlanQuery = (memberId: string) => queryOptions({
  queryKey: ["workouts", "plan", memberId],
  queryFn: async (): Promise<WorkoutPlan | null> => {
    const { data, error } = await supabase.from("workout_plans")
      .select("id, name, description, updated_at, workout_days(id, day_label, sort_order, exercises(id, name, sets, reps, rest_seconds, instructions, sort_order))")
      .eq("member_id", memberId).eq("is_active", true).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (error) throw error;
    return data ? sortPlan(data as WorkoutPlan) : null;
  },
});

/** Members the signed-in staff member can plan for: all members for admins, assigned ones for trainers. */
export const workoutRosterQuery = (userId: string, isAdmin: boolean) => queryOptions({
  queryKey: ["workouts", "roster", userId, isAdmin],
  queryFn: async () => {
    let ids: string[] | null = null;
    if (!isAdmin) {
      const { data: t } = await supabase.from("trainers").select("id").eq("profile_id", userId).maybeSingle();
      if (!t) return [];
      const { data: a, error } = await supabase.from("trainer_assignments").select("member_id").eq("trainer_id", t.id);
      if (error) throw error;
      ids = a.map((r) => r.member_id);
      if (ids.length === 0) return [];
    } else {
      const { data: r, error } = await supabase.from("user_roles").select("user_id").eq("role", "member");
      if (error) throw error;
      ids = r.map((x) => x.user_id);
      if (ids.length === 0) return [];
    }
    const [profiles, plans] = await Promise.all([
      supabase.from("profiles").select("id, member_code, full_name, is_active").in("id", ids).order("full_name"),
      supabase.from("workout_plans").select("member_id, name, updated_at").in("member_id", ids).eq("is_active", true),
    ]);
    if (profiles.error) throw profiles.error;
    if (plans.error) throw plans.error;
    const planBy = new Map(plans.data.map((p) => [p.member_id, p]));
    return profiles.data.map((p) => ({ id: p.id, code: p.member_code, name: p.full_name || "(no name)", isActive: p.is_active, plan: planBy.get(p.id) ?? null }));
  },
});

export const trainersQuery = queryOptions({
  queryKey: ["workouts", "trainers"],
  queryFn: async () => {
    const { data, error } = await supabase.from("trainers").select("id, specialization, profiles(full_name)").eq("is_active", true);
    if (error) throw error;
    return data.map((t) => ({ id: t.id, name: (t.profiles as { full_name: string | null } | null)?.full_name || "Trainer", specialization: t.specialization }));
  },
});

export const assignmentQuery = (memberId: string) => queryOptions({
  queryKey: ["workouts", "assignment", memberId],
  queryFn: async () => {
    const { data, error } = await supabase.from("trainer_assignments").select("trainer_id").eq("member_id", memberId).maybeSingle();
    if (error) throw error;
    return data?.trainer_id ?? null;
  },
});

export const todayDoneQuery = (memberId: string) => queryOptions({
  queryKey: ["workouts", "done", memberId, gymToday()],
  queryFn: async () => {
    const { data, error } = await supabase.from("workout_completions").select("exercise_id").eq("member_id", memberId).eq("completed_on", gymToday());
    if (error) throw error;
    return data.map((r) => r.exercise_id);
  },
});
