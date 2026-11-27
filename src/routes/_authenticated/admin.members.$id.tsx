import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { memberQuery, invalidateAdmin, activePlansQuery } from "@/lib/admin-queries";
import { updateMember } from "@/lib/members.functions";
import { updateMemberSchema } from "@/lib/member-schema";
import { fmtDate } from "@/lib/dates";
import { btnCls } from "@/components/site/AuthCard";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { ProfileFields } from "@/components/admin/ProfileFields";
import { TrainerSelect } from "@/components/admin/TrainerSelect";
import { assignmentQuery, trainersQuery } from "@/lib/workout-queries";
import { BillingPanel } from "@/components/admin/BillingPanel";
import { AdminError, AdminNotFound } from "@/components/admin/RouteStates";

export const Route = createFileRoute("/_authenticated/admin/members/$id")({
  beforeLoad: ({ context }) => { if (!context.roles.includes("admin")) throw redirect({ to: "/admin" }); },
  loader: ({ context, params }) => Promise.all([context.queryClient.ensureQueryData(memberQuery(params.id)), context.queryClient.ensureQueryData(activePlansQuery), context.queryClient.ensureQueryData(trainersQuery), context.queryClient.ensureQueryData(assignmentQuery(params.id))]),
  component: MemberDetail,
  errorComponent: AdminError,
  notFoundComponent: AdminNotFound,
});

function MemberDetail() {
  const { id } = Route.useParams();
  const { user } = Route.useRouteContext();
  const { data } = useSuspenseQuery(memberQuery(id));
  const { profile: p } = data;
  const qc = useQueryClient();
  const save = useServerFn(updateMember);
  const [active, setActive] = useState(p.is_active);
  const [error, setError] = useState<string | null>(null);
  const m = useMutation({
    mutationFn: (d: unknown) => save({ data: d }),
    onSuccess: async (r) => {
      if (!r.ok) return setError(r.error);
      await invalidateAdmin(qc);
      toast.success("Changes saved");
    },
    onError: () => setError("Something went wrong. Please try again."),
  });
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const raw = { ...Object.fromEntries(new FormData(e.currentTarget)), id, isActive: active };
    const r = updateMemberSchema.safeParse(raw);
    if (!r.success) return setError(r.error.issues[0]?.message ?? "Check the details");
    setError(null);
    m.mutate(raw);
  };
  const isSelf = user.id === id;

  return (
    <div className="space-y-6">
      <Link to="/admin/members" search={{ q: "", status: "all", tab: data.roles.includes("trainer") ? "trainers" : "members" }} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary"><ArrowLeft className="h-4 w-4" /> Back</Link>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-2xl font-bold">{p.full_name || "(no name)"}</h2>
          <p className="truncate text-sm text-muted-foreground">{p.member_code} · {p.email} · joined {fmtDate(p.joined_on)} · <span className="capitalize">{data.roles.join(", ") || "no role"}</span></p>
        </div>
        <StatusBadge status={data.status} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <form onSubmit={onSubmit} noValidate className="space-y-4 rounded-2xl border border-border bg-card p-5">
          <h3 className="font-semibold">Profile</h3>
          <ProfileFields d={{ fullName: p.full_name, phone: p.phone, dateOfBirth: p.date_of_birth, gender: p.gender, address: p.address, emergencyContact: p.emergency_contact }} />
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" checked={active} disabled={isSelf} onChange={(e) => setActive(e.target.checked)} className="h-4 w-4 accent-primary" />
            Account active {isSelf ? "(you can't deactivate yourself)" : "— deactivated accounts can't sign in"}
          </label>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <button disabled={m.isPending} className={btnCls}>{m.isPending ? "Saving…" : "Save changes"}</button>
        </form>

        <div className="space-y-6">
          {data.roles.includes("member") && <TrainerSelect memberId={id} />}
          <BillingPanel memberId={id} memberships={data.memberships} payments={data.payments} />
        </div>
      </div>
    </div>
  );
}
