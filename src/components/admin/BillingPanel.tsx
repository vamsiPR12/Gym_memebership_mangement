import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { activePlansQuery, invalidateAdmin } from "@/lib/admin-queries";
import { assignMembership, recordPayment, voidPayment } from "@/lib/billing.functions";
import { assignMembershipSchema, membershipEndDate, paymentMethods, recordPaymentSchema, renewalStartDate, voidPaymentSchema } from "@/lib/billing";
import { formatINR } from "@/lib/config";
import { fmtDate, gymToday } from "@/lib/dates";
import type { MembershipRow } from "@/lib/member-status";
import { btnCls, inputCls } from "@/components/site/AuthCard";
import { StatusBadge } from "./StatusBadge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

type Ms = MembershipRow & { id: string; planId: string };
type Pay = { id: string; membership_id: string | null; amount_paise: number; paid_on: string; method: string; reference: string; notes: string | null; status: "confirmed" | "voided" };
type Result = { ok: true } | { ok: false; error: string };

const methodLabel: Record<string, string> = { cash: "Cash", upi: "UPI", card: "Card", bank_transfer: "Bank transfer" };
const smallBtn = "rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:border-primary hover:text-primary disabled:opacity-60";

function useAction<T>(fn: (a: { data: T }) => Promise<Result>, done: () => void, okMsg: string) {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const m = useMutation({
    mutationFn: (d: T) => fn({ data: d }),
    onSuccess: async (r) => {
      if (!r.ok) return setError(r.error);
      await invalidateAdmin(qc);
      toast.success(okMsg);
      done();
    },
    onError: () => setError("Something went wrong. Please try again."),
  });
  return { m, error, setError };
}

function PaymentInputs({ defaultRupees }: { defaultRupees: number }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm">Amount (₹)<input name="amountRupees" type="number" min="1" step="0.01" defaultValue={defaultRupees} className={`${inputCls} mt-1`} /></label>
      <label className="text-sm">Paid on<input name="paidOn" type="date" defaultValue={gymToday()} className={`${inputCls} mt-1`} /></label>
      <label className="text-sm">Method
        <select name="method" defaultValue="cash" className={`${inputCls} mt-1`}>{paymentMethods.map((m) => <option key={m} value={m}>{methodLabel[m]}</option>)}</select>
      </label>
      <label className="text-sm">Reference <span className="text-muted-foreground">(optional)</span><input name="reference" maxLength={60} placeholder="UPI ID / receipt no." className={`${inputCls} mt-1`} /></label>
      <label className="text-sm sm:col-span-2">Notes <span className="text-muted-foreground">(optional)</span><input name="notes" maxLength={300} className={`${inputCls} mt-1`} /></label>
    </div>
  );
}

const paymentFrom = (f: FormData) => ({
  amountRupees: f.get("amountRupees"), paidOn: f.get("paidOn"), method: f.get("method"), reference: f.get("reference") ?? "", notes: f.get("notes") ?? "",
});

function AssignDialog({ memberId, latestEnd }: { memberId: string; latestEnd: string | null }) {
  const { data: plans } = useSuspenseQuery(activePlansQuery);
  const [open, setOpen] = useState(false);
  const [planId, setPlanId] = useState(plans[0]?.id ?? "");
  const [start, setStart] = useState(renewalStartDate(gymToday(), latestEnd));
  const [pay, setPay] = useState(true);
  const plan = plans.find((p) => p.id === planId);
  const { m, error, setError } = useAction(useServerFn(assignMembership), () => setOpen(false), "Membership assigned");
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const raw = { memberId, planId, startDate: start, recordPayment: pay, ...(pay ? { payment: paymentFrom(new FormData(e.currentTarget)) } : {}) };
    const r = assignMembershipSchema.safeParse(raw);
    if (!r.success) return setError(r.error.issues[0]?.message ?? "Check the details");
    setError(null);
    m.mutate(r.data);
  };
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); setError(null); if (o) setStart(renewalStartDate(gymToday(), latestEnd)); }}>
      <DialogTrigger asChild><button className={smallBtn}>{latestEnd ? "Renew / assign plan" : "Assign plan"}</button></DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Assign membership</DialogTitle></DialogHeader>
        {plans.length === 0 ? <p className="text-sm text-muted-foreground">No active plans. Add a plan first.</p> : (
          <form onSubmit={onSubmit} noValidate className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm">Plan
                <select value={planId} onChange={(e) => setPlanId(e.target.value)} className={`${inputCls} mt-1`}>
                  {plans.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.duration_days} days · {formatINR(p.price_paise / 100)}</option>)}
                </select>
              </label>
              <label className="text-sm">Start date<input type="date" value={start} onChange={(e) => setStart(e.target.value)} className={`${inputCls} mt-1`} /></label>
            </div>
            {plan && start && <p className="text-sm text-muted-foreground">Ends on <span className="text-foreground">{fmtDate(membershipEndDate(start, plan.duration_days))}</span></p>}
            <label className="flex items-center gap-3 text-sm">
              <input type="checkbox" checked={pay} onChange={(e) => setPay(e.target.checked)} className="h-4 w-4 accent-primary" />
              Payment received now
            </label>
            {pay ? <PaymentInputs key={planId} defaultRupees={(plan?.price_paise ?? 0) / 100} /> :
              <p className="text-sm text-muted-foreground">The membership stays pending until a payment is recorded.</p>}
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <button disabled={m.isPending} className={btnCls}>{m.isPending ? "Saving…" : "Assign membership"}</button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function RecordPaymentDialog({ ms, defaultRupees }: { ms: Ms; defaultRupees: number }) {
  const [open, setOpen] = useState(false);
  const { m, error, setError } = useAction(useServerFn(recordPayment), () => setOpen(false), "Payment recorded");
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const r = recordPaymentSchema.safeParse({ membershipId: ms.id, ...paymentFrom(new FormData(e.currentTarget)) });
    if (!r.success) return setError(r.error.issues[0]?.message ?? "Check the details");
    setError(null);
    m.mutate(r.data);
  };
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); setError(null); }}>
      <DialogTrigger asChild><button className={smallBtn}>Record payment</button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Record payment · {ms.planName}</DialogTitle></DialogHeader>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <PaymentInputs defaultRupees={defaultRupees} />
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <button disabled={m.isPending} className={btnCls}>{m.isPending ? "Saving…" : "Record payment"}</button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function VoidDialog({ pay }: { pay: Pay }) {
  const [open, setOpen] = useState(false);
  const { m, error, setError } = useAction(useServerFn(voidPayment), () => setOpen(false), "Payment voided");
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const r = voidPaymentSchema.safeParse({ paymentId: pay.id, reason: new FormData(e.currentTarget).get("reason") });
    if (!r.success) return setError(r.error.issues[0]?.message ?? "Check the details");
    setError(null);
    m.mutate(r.data);
  };
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); setError(null); }}>
      <DialogTrigger asChild><button className="text-xs text-muted-foreground hover:text-destructive">Void</button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Void payment {pay.reference}</DialogTitle></DialogHeader>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <p className="text-sm text-muted-foreground">The payment stays on record, marked voided. To correct an amount, void it and record a new payment.</p>
          <label className="block text-sm">Reason<input name="reason" maxLength={200} className={`${inputCls} mt-1`} /></label>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <button disabled={m.isPending} className={btnCls}>{m.isPending ? "Voiding…" : "Void payment"}</button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function BillingPanel({ memberId, memberships, payments }: { memberId: string; memberships: Ms[]; payments: Pay[] }) {
  const { data: plans } = useSuspenseQuery(activePlansQuery);
  const priceOf = (planId: string) => (plans.find((p) => p.id === planId)?.price_paise ?? 0) / 100;
  const paidIds = new Set(payments.filter((p) => p.status === "confirmed").map((p) => p.membership_id));
  return (
    <>
      <section className="rounded-2xl border border-border bg-card p-5">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <h3 className="font-semibold">Memberships</h3>
          <AssignDialog memberId={memberId} latestEnd={memberships[0]?.end_date ?? null} />
        </div>
        {memberships.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">No memberships yet.</p> : (
          <ul className="mt-3 divide-y divide-border text-sm">
            {memberships.map((ms) => (
              <li key={ms.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2">
                <div className="min-w-0">
                  <p className="truncate font-medium">{ms.planName ?? "Plan"}</p>
                  <p className="truncate text-xs text-muted-foreground">{fmtDate(ms.start_date)} – {fmtDate(ms.end_date)}{!paidIds.has(ms.id) && " · unpaid"}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {ms.status !== "cancelled" && ms.status !== "expired" && !paidIds.has(ms.id) && <RecordPaymentDialog ms={ms} defaultRupees={priceOf(ms.planId)} />}
                  <StatusBadge status={ms.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="rounded-2xl border border-border bg-card p-5">
        <h3 className="font-semibold">Payments</h3>
        {payments.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">No payments recorded.</p> : (
          <ul className="mt-3 divide-y divide-border text-sm">
            {payments.map((pay) => (
              <li key={pay.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2">
                <div className="min-w-0">
                  <p className="truncate">{fmtDate(pay.paid_on)} · {methodLabel[pay.method] ?? pay.method} · {pay.reference}</p>
                  {pay.notes && <p className="truncate text-xs text-muted-foreground">{pay.notes}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className={pay.status === "voided" ? "text-muted-foreground line-through" : "font-medium"}>{formatINR(pay.amount_paise / 100)}</span>
                  {pay.status === "confirmed" && <VoidDialog pay={pay} />}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
