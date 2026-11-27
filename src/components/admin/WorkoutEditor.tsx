import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { saveWorkoutPlan } from "@/lib/workouts.functions";
import { blankExercise, workoutPlanSchema, type DayDraft, type ExerciseDraft } from "@/lib/workout-schema";
import type { WorkoutPlan } from "@/lib/workout-queries";
import { btnCls, inputCls } from "@/components/site/AuthCard";

const toDraft = (p: WorkoutPlan | null): DayDraft[] =>
  p?.workout_days.map((d) => ({
    label: d.day_label,
    exercises: d.exercises.map((e) => ({ name: e.name, sets: String(e.sets), reps: e.reps, restSeconds: String(e.rest_seconds), instructions: e.instructions ?? "" })),
  })) ?? [{ label: "Day 1", exercises: [blankExercise()] }];

const cell = `${inputCls} !px-3 !py-2`;

export function WorkoutEditor({ memberId, plan }: { memberId: string; plan: WorkoutPlan | null }) {
  const [name, setName] = useState(plan?.name ?? "");
  const [description, setDescription] = useState(plan?.description ?? "");
  const [days, setDays] = useState<DayDraft[]>(() => toDraft(plan));
  const [error, setError] = useState<string | null>(null);
  const qc = useQueryClient();
  const save = useServerFn(saveWorkoutPlan);
  const m = useMutation({
    mutationFn: (d: unknown) => save({ data: d }),
    onSuccess: async (r) => {
      if (!r.ok) return setError(r.error);
      await qc.invalidateQueries({ queryKey: ["workouts"] });
      toast.success("Workout plan saved");
    },
    onError: () => setError("Something went wrong. Please try again."),
  });

  const setDay = (i: number, f: (d: DayDraft) => DayDraft) => setDays((ds) => ds.map((d, k) => (k === i ? f(d) : d)));
  const setEx = (i: number, j: number, patch: Partial<ExerciseDraft>) =>
    setDay(i, (d) => ({ ...d, exercises: d.exercises.map((e, k) => (k === j ? { ...e, ...patch } : e)) }));

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const raw = { memberId, name, description, days };
    const r = workoutPlanSchema.safeParse(raw);
    if (!r.success) return setError(r.error.issues[0]?.message ?? "Check the plan");
    setError(null);
    m.mutate(raw);
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <div className="grid gap-3 rounded-2xl border border-border bg-card p-5 sm:grid-cols-2">
        <label className="text-sm">Plan name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Beginner strength" className={`${inputCls} mt-1`} /></label>
        <label className="text-sm">Description <span className="text-muted-foreground">(optional)</span><input value={description} onChange={(e) => setDescription(e.target.value)} className={`${inputCls} mt-1`} /></label>
      </div>
      {days.map((day, i) => (
        <section key={i} className="space-y-3 rounded-2xl border border-border bg-card p-5">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <input aria-label={`Day ${i + 1} name`} value={day.label} onChange={(e) => setDay(i, (d) => ({ ...d, label: e.target.value }))} className={`${cell} font-semibold`} />
            <button type="button" disabled={days.length === 1} onClick={() => setDays((ds) => ds.filter((_, k) => k !== i))} aria-label="Remove day" className="text-muted-foreground hover:text-destructive disabled:opacity-30"><Trash2 className="h-4 w-4" /></button>
          </div>
          {day.exercises.map((ex, j) => (
            <div key={j} className="grid gap-2 rounded-xl border border-border/60 p-3 sm:grid-cols-[minmax(0,2fr)_4.5rem_5.5rem_5.5rem_auto]">
              <input aria-label="Exercise" placeholder="Exercise" value={ex.name} onChange={(e) => setEx(i, j, { name: e.target.value })} className={cell} />
              <input aria-label="Sets" type="number" min="1" value={ex.sets} onChange={(e) => setEx(i, j, { sets: e.target.value })} className={cell} />
              <input aria-label="Reps" placeholder="Reps" value={ex.reps} onChange={(e) => setEx(i, j, { reps: e.target.value })} className={cell} />
              <input aria-label="Rest (sec)" type="number" min="0" value={ex.restSeconds} onChange={(e) => setEx(i, j, { restSeconds: e.target.value })} className={cell} />
              <button type="button" disabled={day.exercises.length === 1} onClick={() => setDay(i, (d) => ({ ...d, exercises: d.exercises.filter((_, k) => k !== j) }))} aria-label="Remove exercise" className="justify-self-end text-muted-foreground hover:text-destructive disabled:opacity-30"><Trash2 className="h-4 w-4" /></button>
              <input aria-label="Instructions" placeholder="Instructions (optional)" value={ex.instructions} onChange={(e) => setEx(i, j, { instructions: e.target.value })} className={`${cell} sm:col-span-5`} />
            </div>
          ))}
          <p className="text-xs text-muted-foreground">Columns: exercise · sets · reps · rest in seconds</p>
          <button type="button" disabled={day.exercises.length >= 20} onClick={() => setDay(i, (d) => ({ ...d, exercises: [...d.exercises, blankExercise()] }))} className="inline-flex items-center gap-1 text-sm text-primary"><Plus className="h-4 w-4" /> Add exercise</button>
        </section>
      ))}
      <button type="button" disabled={days.length >= 7} onClick={() => setDays((ds) => [...ds, { label: `Day ${ds.length + 1}`, exercises: [blankExercise()] }])} className="inline-flex items-center gap-1 rounded-lg border border-border px-4 py-2 text-sm hover:border-primary hover:text-primary disabled:opacity-50"><Plus className="h-4 w-4" /> Add day</button>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <button disabled={m.isPending} className={`${btnCls} sm:w-auto sm:px-8`}>{m.isPending ? "Saving…" : "Save plan"}</button>
    </form>
  );
}
