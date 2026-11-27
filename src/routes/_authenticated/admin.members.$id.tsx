import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { memberQuery, invalidateAdmin } from "@/lib/admin-queries";
import { updateMember } from "@/lib/members.functions";
import { updateMemberSchema } from "@/lib/member-schema";
import { formatINR } from "@/lib/config";
import { fmtDate } from "@/lib/dates";
import { btnCls } from "@/components/site/AuthCard";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { ProfileFields } from "@/components/admin/ProfileFields";
import { AdminError, AdminNotFound } from "@/components/admin/RouteStates";

export const Route = createFileRoute("/_authenticated/admin/members/$id")({
  beforeLoad: ({ context }) => { if (!context.roles.includes("admin")) throw redirect({ to: "/admin" }); },
  loader: ({ context, params }) => context.queryClient.ensureQueryData(memberQuery(params.id)),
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
          <section className="rounded-2xl border border-border bg-card p-5">
            <h3 className="font-semibold">Memberships</h3>
            {data.memberships.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">No memberships yet. Assigning plans comes in Phase 6.</p> : (
              <ul className="mt-3 divide-y divide-border text-sm">
                {data.memberships.map((ms, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 py-2"><span className="min-w-0 truncate">{ms.planName ?? "Plan"} · {fmtDate(ms.start_date)} – {fmtDate(ms.end_date)}</span><StatusBadge status={ms.status} /></li>
                ))}
              </ul>
            )}
          </section>
          <section className="rounded-2xl border border-border bg-card p-5">
            <h3 className="font-semibold">Payments</h3>
            {data.payments.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">No payments recorded.</p> : (
              <ul className="mt-3 divide-y divide-border text-sm">
                {data.payments.map((pay) => (
                  <li key={pay.id} className="flex items-center justify-between gap-3 py-2">
                    <span className="min-w-0 truncate">{fmtDate(pay.paid_on)} · <span className="uppercase">{pay.method.replace("_", " ")}</span> · {pay.reference}</span>
                    <span className={pay.status === "voided" ? "text-muted-foreground line-through" : "font-medium"}>{formatINR(pay.amount_paise / 100)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
