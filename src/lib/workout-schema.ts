import { z } from "zod";

export const exerciseSchema = z.object({
  name: z.string().trim().min(2, "Each exercise needs a name").max(80, "Exercise name is too long"),
  sets: z.coerce.number().int("Sets must be a whole number").min(1, "Sets must be at least 1").max(20, "Sets can be at most 20"),
  reps: z.string().trim().min(1, "Enter reps (e.g. 10 or 8-12)").max(20, "Reps is too long"),
  restSeconds: z.coerce.number().int().min(0, "Rest can't be negative").max(600, "Rest can be at most 600 seconds"),
  instructions: z.string().trim().max(300, "Instructions are too long"),
});

export const daySchema = z.object({
  label: z.string().trim().min(1, "Each day needs a name").max(40, "Day name is too long"),
  exercises: z.array(exerciseSchema).min(1, "Each day needs at least one exercise").max(20),
});

export const workoutPlanSchema = z.object({
  memberId: z.string().uuid(),
  name: z.string().trim().min(2, "Plan name needs at least 2 characters").max(80, "Plan name is too long"),
  description: z.string().trim().max(300, "Description is too long"),
  days: z.array(daySchema).min(1, "Add at least one day").max(7, "A plan can have at most 7 days"),
});

export type WorkoutPlanInput = z.input<typeof workoutPlanSchema>;
export type ExerciseDraft = { name: string; sets: string; reps: string; restSeconds: string; instructions: string };
export type DayDraft = { label: string; exercises: ExerciseDraft[] };
export const blankExercise = (): ExerciseDraft => ({ name: "", sets: "3", reps: "10", restSeconds: "60", instructions: "" });

/** Share of a day's exercises the member has ticked off (0–100, whole number). */
export const dayProgress = (exerciseIds: string[], doneIds: Set<string>) =>
  exerciseIds.length === 0 ? 0 : Math.round((exerciseIds.filter((id) => doneIds.has(id)).length / exerciseIds.length) * 100);
