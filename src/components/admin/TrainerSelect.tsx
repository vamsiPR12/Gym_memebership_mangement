import { useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { assignTrainer } from "@/lib/workouts.functions";
import { assignmentQuery, trainersQuery } from "@/lib/workout-queries";
import { inputCls } from "@/components/site/AuthCard";

export function TrainerSelect({ memberId }: { memberId: string }) {
  const { data: trainers } = useSuspenseQuery(trainersQuery);
  const { data: current } = useSuspenseQuery(assignmentQuery(memberId));
  const [error, setError] = useState<string | null>(null);
  const qc = useQueryClient();
  const assign = useServerFn(assignTrainer);
  const m = useMutation({
    mutationFn: (trainerId: string | null) => assign({ data: { memberId, trainerId } }),
    onSuccess: async (r) => {
      if (!r.ok) return setError(r.error);
      setError(null);
      await qc.invalidateQueries({ queryKey: ["workouts"] });
      toast.success("Trainer updated");
    },
    onError: () => setError("Something went wrong. Please try again."),
  });
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h3 className="font-semibold">Trainer & workouts</h3>
        <Link to="/admin/workouts/$memberId" params={{ memberId }} className="text-sm text-primary">Workout plan →</Link>
      </div>
      <label className="mt-3 block text-sm">Assigned trainer
        <select value={current ?? ""} disabled={m.isPending} onChange={(e) => m.mutate(e.target.value || null)} className={`${inputCls} mt-1`}>
          <option value="">No trainer</option>
          {trainers.map((t) => <option key={t.id} value={t.id}>{t.name}{t.specialization ? ` · ${t.specialization}` : ""}</option>)}
        </select>
      </label>
      {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
    </section>
  );
}
