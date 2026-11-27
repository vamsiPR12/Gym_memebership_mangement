import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { peopleQuery } from "@/lib/admin-queries";
import { fmtDate } from "@/lib/dates";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { AddPersonDialog } from "@/components/admin/AddPersonDialog";
import { AdminError, AdminNotFound } from "@/components/admin/RouteStates";

const STATUSES = ["all", "active", "pending", "expired", "none", "inactive"] as const;
const statusLabel: Record<(typeof STATUSES)[number], string> = { all: "All", active: "Active", pending: "Pending", expired: "Expired", none: "No plan", inactive: "Deactivated" };

export const Route = createFileRoute("/_authenticated/admin/members/")({
  validateSearch: (s: Record<string, unknown>) => ({
    q: typeof s["q"] === "string" ? s["q"] : "",
    status: typeof s["status"] === "string" ? s["status"] : "all",
    tab: s["tab"] === "trainers" ? ("trainers" as const) : ("members" as const),
  }),
  beforeLoad: ({ context }) => { if (!context.roles.includes("admin")) throw redirect({ to: "/admin" }); },
  loader: ({ context }) => context.queryClient.ensureQueryData(peopleQuery),
  component: Members,
  errorComponent: AdminError,
  notFoundComponent: AdminNotFound,
});

function Members() {
  const { data } = useSuspenseQuery(peopleQuery);
  const { q, status, tab } = Route.useSearch();
  const navigate = Route.useNavigate();
  const role = tab === "trainers" ? "trainer" : "member";
  const needle = q.trim().toLowerCase();
  const rows = data
    .filter((p) => p.roles.includes(role))
    .filter((p) => tab === "trainers" || status === "all" || p.status === status)
    .filter((p) => !needle || [p.name, p.code, p.email ?? "", p.phone ?? ""].some((v) => v.toLowerCase().includes(needle)));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="flex gap-1 rounded-lg bg-secondary p-1 text-sm">
          {(["members", "trainers"] as const).map((t) => (
            <Link key={t} to="." search={(prev) => ({ ...prev, tab: t })} className={`rounded-md px-3 py-1.5 capitalize ${tab === t ? "bg-background font-semibold text-foreground" : "text-muted-foreground"}`}>{t}</Link>
          ))}
        </div>
        <AddPersonDialog />
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input aria-label="Search" value={q} onChange={(e) => navigate({ to: ".", search: (prev) => ({ ...prev, q: e.target.value }), replace: true })}
            placeholder="Search name, member ID, email or phone" className="w-full rounded-lg border border-border bg-input/30 py-2 pl-9 pr-3 text-sm outline-hidden focus:border-primary" />
        </label>
        {tab === "members" && (
          <select aria-label="Status" value={status} onChange={(e) => navigate({ to: ".", search: (prev) => ({ ...prev, status: e.target.value }), replace: true })}
            className="rounded-lg border border-border bg-input/30 px-3 py-2 text-sm">
            {STATUSES.map((s) => <option key={s} value={s}>{statusLabel[s]}</option>)}
          </select>
        )}
      </div>
      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b border-border text-left text-xs uppercase text-muted-foreground">
            <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">ID</th><th className="hidden px-4 py-3 md:table-cell">Phone</th>
              {tab === "members" && <th className="hidden px-4 py-3 lg:table-cell">Plan</th>}
              {tab === "members" && <th className="hidden px-4 py-3 lg:table-cell">Ends</th>}
              <th className="px-4 py-3">Status</th></tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((p) => (
              <tr key={p.id} className="hover:bg-secondary/40">
                <td className="px-4 py-3"><Link to="/admin/members/$id" params={{ id: p.id }} className="font-medium hover:text-primary">{p.name}</Link><p className="text-xs text-muted-foreground">{p.email}</p></td>
                <td className="px-4 py-3 text-muted-foreground">{p.code}</td>
                <td className="hidden px-4 py-3 text-muted-foreground md:table-cell">{p.phone ?? "—"}</td>
                {tab === "members" && <td className="hidden px-4 py-3 lg:table-cell">{p.membership?.planName ?? "—"}</td>}
                {tab === "members" && <td className="hidden px-4 py-3 lg:table-cell">{fmtDate(p.membership?.end_date)}</td>}
                <td className="px-4 py-3"><StatusBadge status={tab === "trainers" ? (p.isActive ? "active" : "inactive") : p.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">No {tab} match.</p>}
      </div>
    </div>
  );
}
