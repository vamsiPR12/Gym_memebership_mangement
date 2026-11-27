import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { reportsQuery } from "@/lib/report-queries";
import { revenueByMethod, revenueByMonth, toCsv } from "@/lib/reports";
import { formatINR } from "@/lib/config";
import { fmtDate } from "@/lib/dates";
import { AdminError, AdminNotFound } from "@/components/admin/RouteStates";

export const Route = createFileRoute("/_authenticated/admin/reports")({
  beforeLoad: ({ context }) => { if (!context.roles.includes("admin")) throw redirect({ to: "/admin" }); },
  loader: ({ context }) => context.queryClient.ensureQueryData(reportsQuery),
  component: Reports,
  errorComponent: AdminError,
  notFoundComponent: AdminNotFound,
});

const card = "rounded-2xl border border-border bg-card p-5";
const methodLabel: Record<string, string> = { cash: "Cash", upi: "UPI", card: "Card", bank_transfer: "Bank transfer" };
const monthLabel = (ym: string) => new Date(`${ym}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "short", year: "2-digit", timeZone: "UTC" });
type Named = { full_name: string | null; member_code: string } | null;

function Reports() {
  const { data } = useSuspenseQuery(reportsQuery);
  const monthly = revenueByMonth(data.payments, data.months);
  const max = Math.max(1, ...monthly.map((m) => m.paise));
  const thisMonth = data.today.slice(0, 7);
  const byMethod = revenueByMethod(data.payments, thisMonth);
  const methodTotal = Object.values(byMethod).reduce((a, b) => a + b, 0);
  const joinsBy = data.months.map((m) => ({ m, n: data.joins.filter((j) => j.startsWith(m)).length }));

  const download = () => {
    const rows = data.payments.map((p) => {
      const who = p.profiles as Named;
      return { date: p.paid_on, member: who?.full_name ?? "", code: who?.member_code ?? "", method: methodLabel[p.method] ?? p.method, reference: p.reference, amount_inr: (p.amount_paise / 100).toFixed(2), status: p.status };
    });
    const blob = new Blob([toCsv(rows, ["date", "member", "code", "method", "reference", "amount_inr", "status"])], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `payments-${data.months[0]}-to-${thisMonth}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h2 className="truncate text-2xl font-bold">Reports</h2>
        <button onClick={download} className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm hover:border-primary hover:text-primary"><Download className="h-4 w-4" /> Payments CSV</button>
      </div>

      <section className={card}>
        <h3 className="font-semibold">Revenue — last 6 months</h3>
        <div className="mt-5 grid h-48 grid-cols-6 items-end gap-3">
          {monthly.map((m) => (
            <div key={m.month} className="flex h-full flex-col items-center justify-end gap-2">
              <span className="text-xs text-muted-foreground">{m.paise ? formatINR(m.paise / 100) : "—"}</span>
              <div className="w-full rounded-t-md bg-primary" style={{ height: `${Math.max(2, (m.paise / max) * 100)}%` }} />
              <span className="text-xs">{monthLabel(m.month)}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className={card}>
          <h3 className="font-semibold">This month by payment method</h3>
          {methodTotal === 0 ? <p className="mt-2 text-sm text-muted-foreground">No payments this month yet.</p> : (
            <ul className="mt-4 space-y-3 text-sm">
              {Object.entries(byMethod).sort((a, b) => b[1] - a[1]).map(([k, v]) => (
                <li key={k}>
                  <div className="flex justify-between"><span>{methodLabel[k] ?? k}</span><span className="font-medium">{formatINR(v / 100)}</span></div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full bg-primary" style={{ width: `${(v / methodTotal) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className={card}>
          <h3 className="font-semibold">New members per month</h3>
          <ul className="mt-4 grid grid-cols-3 gap-3 text-center sm:grid-cols-6">
            {joinsBy.map((j) => <li key={j.m} className="rounded-xl bg-secondary p-3"><p className="text-xl font-bold text-primary">{j.n}</p><p className="text-xs text-muted-foreground">{monthLabel(j.m)}</p></li>)}
          </ul>
        </section>
      </div>

      <section className={card}>
        <h3 className="font-semibold">Expiring in the next 14 days</h3>
        {data.expiring.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">No memberships expiring soon.</p> : (
          <ul className="mt-3 divide-y divide-border text-sm">
            {data.expiring.map((e) => {
              const who = e.profiles as (Named & { phone?: string | null }) | null;
              return (
                <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2">
                  <Link to="/admin/members/$id" params={{ id: e.member_id }} className="min-w-0 truncate hover:text-primary">
                    {who?.full_name || "(no name)"} <span className="text-xs text-muted-foreground">{who?.member_code} · {(e.membership_plans as { name: string } | null)?.name}{who?.phone ? ` · ${who.phone}` : ""}</span>
                  </Link>
                  <span className="shrink-0 text-muted-foreground">{fmtDate(e.end_date)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
