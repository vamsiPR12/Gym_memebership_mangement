import { createFileRoute, redirect } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CheckCircle2, Circle, LayoutDashboard, Megaphone } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { DashShell } from "@/components/site/DashShell";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { AdminError, AdminNotFound } from "@/components/admin/RouteStates";
import { myMembershipQuery } from "@/lib/portal-queries";
import { myAnnouncementsQuery } from "@/lib/announcement-queries";
import { unreadCount } from "@/lib/announcement-schema";
import { activePlanQuery, todayDoneQuery } from "@/lib/workout-queries";
import { dayProgress } from "@/lib/workout-schema";
import { formatINR } from "@/lib/config";
import { fmtDate, gymToday } from "@/lib/dates";

export const Route = createFileRoute("/_authenticated/portal")({
  beforeLoad: ({ context }) => {
    if (!context.roles.includes("member")) throw redirect({ to: context.roles.length ? "/admin" : "/login" });
  },
  loader: ({ context }) => Promise.all([
    context.queryClient.ensureQueryData(myMembershipQuery(context.user.id)),
    context.queryClient.ensureQueryData(activePlanQuery(context.user.id)),
    context.queryClient.ensureQueryData(todayDoneQuery(context.user.id)),
    context.queryClient.ensureQueryData(myAnnouncementsQuery(context.user.id)),
  ]),
  component: Portal,
  errorComponent: AdminError,
  notFoundComponent: AdminNotFound,
});

const card = "rounded-2xl border border-border bg-card p-5";
const methodLabel: Record<string, string> = { cash: "Cash", upi: "UPI", card: "Card", bank_transfer: "Bank transfer" };

function Portal() {
  const { user } = Route.useRouteContext();
  const { data: me } = useSuspenseQuery(myMembershipQuery(user.id));
  const current = me.memberships[0];
  return (
    <DashShell title="Member Dashboard" nav={[{ to: "/portal", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> }]}>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <WorkoutCard userId={user.id} />
        <div className="space-y-6">
          <AnnouncementsCard userId={user.id} />
          <section className={card}>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <h3 className="font-semibold">Membership</h3>
              <StatusBadge status={current?.status ?? "none"} />
            </div>
            {current ? (
              <div className="mt-3 space-y-1 text-sm">
                <p className="text-lg font-bold text-primary">{current.planName}</p>
                <p className="text-muted-foreground">{fmtDate(current.start_date)} – {fmtDate(current.end_date)}</p>
                {current.status === "pending" && <p className="text-muted-foreground">Starts once your payment is recorded at the front desk.</p>}
              </div>
            ) : <p className="mt-2 text-sm text-muted-foreground">No membership yet. Visit the front desk to pick a plan.</p>}
            {me.trainer && <p className="mt-4 border-t border-border pt-3 text-sm">Trainer: <span className="font-medium">{me.trainer.name}</span>{me.trainer.specialization && <span className="text-muted-foreground"> · {me.trainer.specialization}</span>}</p>}
          </section>
          <section className={card}>
            <h3 className="font-semibold">Payment history</h3>
            {me.payments.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">No payments yet.</p> : (
              <ul className="mt-3 divide-y divide-border text-sm">
                {me.payments.map((p) => (
                  <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2">
                    <span className="min-w-0 truncate">{fmtDate(p.paid_on)} · {methodLabel[p.method] ?? p.method} · {p.reference}</span>
                    <span className={p.status === "voided" ? "text-muted-foreground line-through" : "font-medium"}>{formatINR(p.amount_paise / 100)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </DashShell>
  );
}

function WorkoutCard({ userId }: { userId: string }) {
  const { data: plan } = useSuspenseQuery(activePlanQuery(userId));
  const { data: doneList } = useSuspenseQuery(todayDoneQuery(userId));
  const [dayIdx, setDayIdx] = useState(0);
  const qc = useQueryClient();
  const done = new Set(doneList);
  const toggle = useMutation({
    mutationFn: async (exerciseId: string) => {
      const { error } = done.has(exerciseId)
        ? await supabase.from("workout_completions").delete().eq("member_id", userId).eq("exercise_id", exerciseId).eq("completed_on", gymToday())
        : await supabase.from("workout_completions").insert({ member_id: userId, exercise_id: exerciseId, completed_on: gymToday() });
      if (error) throw error;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: todayDoneQuery(userId).queryKey }),
    onError: () => toast.error("Couldn't save that. Please try again."),
  });

  if (!plan || plan.workout_days.length === 0) {
    return <section className={card}><h3 className="font-semibold">Workout plan</h3><p className="mt-2 text-sm text-muted-foreground">Your trainer hasn't set a plan yet.</p></section>;
  }
  const day = plan.workout_days[Math.min(dayIdx, plan.workout_days.length - 1)]!;
  const pct = dayProgress(day.exercises.map((e) => e.id), done);
  return (
    <section className={card}>
      <h3 className="font-semibold">{plan.name}</h3>
      {plan.description && <p className="text-sm text-muted-foreground">{plan.description}</p>}
      <div role="tablist" className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {plan.workout_days.map((d, i) => (
          <button key={d.id} role="tab" aria-selected={d.id === day.id} onClick={() => setDayIdx(i)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm ${d.id === day.id ? "bg-primary font-semibold text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"}`}>{d.day_label}</button>
        ))}
      </div>
      <div className="mt-4">
        <div className="flex justify-between text-xs text-muted-foreground"><span>Today's progress</span><span>{pct}%</span></div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} /></div>
      </div>
      <ul className="mt-4 space-y-2">
        {day.exercises.map((e) => {
          const isDone = done.has(e.id);
          return (
            <li key={e.id}>
              <button onClick={() => toggle.mutate(e.id)} disabled={toggle.isPending} aria-pressed={isDone}
                className="grid w-full grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-xl border border-border p-3 text-left hover:border-primary">
                {isDone ? <CheckCircle2 className="mt-0.5 h-5 w-5 text-primary" /> : <Circle className="mt-0.5 h-5 w-5 text-muted-foreground" />}
                <span className="min-w-0">
                  <span className={`block font-medium ${isDone ? "text-muted-foreground line-through" : ""}`}>{e.name}</span>
                  <span className="block text-xs text-muted-foreground">{e.sets} sets × {e.reps} reps · rest {e.rest_seconds}s</span>
                  {e.instructions && <span className="mt-1 block text-xs text-muted-foreground">{e.instructions}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function AnnouncementsCard({ userId }: { userId: string }) {
  const { data } = useSuspenseQuery(myAnnouncementsQuery(userId));
  const [open, setOpen] = useState<string | null>(null);
  const qc = useQueryClient();
  const read = new Set(data.readIds);
  const markRead = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("announcement_reads").upsert({ announcement_id: id, member_id: userId }, { ignoreDuplicates: true });
      if (error) throw error;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: myAnnouncementsQuery(userId).queryKey }),
  });
  const unread = unreadCount(data.items.map((a) => a.id), read);
  return (
    <section className={card}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h3 className="flex items-center gap-2 font-semibold"><Megaphone className="h-4 w-4 text-primary" /> Announcements</h3>
        {unread > 0 && <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">{unread} new</span>}
      </div>
      {data.items.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">No announcements right now.</p> : (
        <ul className="mt-3 divide-y divide-border">
          {data.items.map((a) => {
            const isOpen = open === a.id;
            const isNew = !read.has(a.id);
            return (
              <li key={a.id} className="py-2">
                <button aria-expanded={isOpen} onClick={() => { setOpen(isOpen ? null : a.id); if (isNew) markRead.mutate(a.id); }} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-left">
                  <span className={`min-w-0 truncate text-sm ${isNew ? "font-semibold" : "text-muted-foreground"}`}>{isNew && <span className="mr-2 inline-block h-2 w-2 rounded-full bg-primary" />}{a.title}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{a.published_at ? fmtDate(a.published_at) : ""}</span>
                </button>
                {isOpen && <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">{a.body}</p>}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
