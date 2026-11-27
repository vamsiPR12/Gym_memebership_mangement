import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Users, BadgeCheck, CalendarClock, IndianRupee } from "lucide-react";
import type { ReactNode } from "react";
import { peopleQuery, statsQuery } from "@/lib/admin-queries";
import { formatINR } from "@/lib/config";
import { fmtDate } from "@/lib/dates";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { AdminError, AdminNotFound } from "@/components/admin/RouteStates";

export const Route = createFileRoute("/_authenticated/admin/")({
  loader: async ({ context }) => {
    if (!context.roles.includes("admin")) return;
    await Promise.all([context.queryClient.ensureQueryData(statsQuery), context.queryClient.ensureQueryData(peopleQuery)]);
  },
  component: Dashboard,
  errorComponent: AdminError,
  notFoundComponent: AdminNotFound,
});

function Dashboard() {
  const { roles } = Route.useRouteContext();
  if (!roles.includes("admin")) {
    return <div className="rounded-2xl border border-border bg-card p-6"><p className="text-muted-foreground">You're signed in as a trainer. Open <Link to="/admin/workouts" className="text-primary">Workouts</Link> to see your assigned members and build their plans.</p></div>;
  }
  return <AdminDashboard />;
}

function Stat({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between text-muted-foreground"><span className="text-sm">{label}</span><span className="text-primary">{icon}</span></div>
      <p className="mt-3 text-3xl font-bold">{value}</p>
    </div>
  );
}

function AdminDashboard() {
  const { data: s } = useSuspenseQuery(statsQuery);
  const { data: people } = useSuspenseQuery(peopleQuery);
  const recent = people.filter((p) => p.roles.includes("member")).slice(0, 6);
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={<Users className="h-5 w-5" />} label="Total members" value={String(s.members)} />
        <Stat icon={<BadgeCheck className="h-5 w-5" />} label="Active memberships" value={String(s.active)} />
        <Stat icon={<CalendarClock className="h-5 w-5" />} label="Expiring in 7 days" value={String(s.expiring)} />
        <Stat icon={<IndianRupee className="h-5 w-5" />} label="Revenue this month" value={formatINR(s.revenuePaise / 100)} />
      </div>
      <section className="rounded-2xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="font-semibold">Newest members</h2>
          <Link to="/admin/members" search={{ q: "", status: "all", tab: "members" }} className="text-sm text-primary">View all</Link>
        </div>
        {recent.length === 0 ? (
          <p className="p-5 text-sm text-muted-foreground">No members yet. Add one from the Members page.</p>
        ) : (
          <ul className="divide-y divide-border">
            {recent.map((p) => (
              <li key={p.id}>
                <Link to="/admin/members/$id" params={{ id: p.id }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-3 hover:bg-secondary/40">
                  <div className="min-w-0"><p className="truncate font-medium">{p.name}</p><p className="truncate text-xs text-muted-foreground">{p.code} · joined {fmtDate(p.joinedOn)}</p></div>
                  <StatusBadge status={p.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
