import { createFileRoute } from "@tanstack/react-router";
import { ShieldCheck, Dumbbell, HeartPulse } from "lucide-react";
import { gymConfig } from "@/lib/config";
import { useSuspenseQuery } from "@tanstack/react-query";
import { plansQuery } from "@/lib/public-data.functions";
import { images } from "@/lib/images";
import { PageHero, PlanCard } from "@/components/site/ui";

export const Route = createFileRoute("/plans")({
  head: () => ({ meta: [{ title: `Membership Plans — ${gymConfig.name}` }, { name: "description", content: "Monthly, quarterly, half-yearly and yearly gym memberships." }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(plansQuery),
  component: Plans,
});

function Plans() {
  const { data: plans } = useSuspenseQuery(plansQuery);
  return (
    <>
      <PageHero img={images.weights} title={<>Membership <span className="text-primary">plans</span></>} text="Pick the commitment that suits you. Longer plans include more coaching." />
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{plans.map((p) => <PlanCard key={p.id} plan={p} />)}</div>
        <div className="mt-16 grid gap-6 md:grid-cols-3">
          {[{ I: Dumbbell, t: "Full access", d: "Every zone and every machine, all opening hours." }, { I: HeartPulse, t: "Guided progress", d: "Personal workout plans and progress tracking in your member portal." }, { I: ShieldCheck, t: "No hidden fees", d: "Pay at the front desk by cash, UPI, card or bank transfer." }].map(({ I, t, d }) => (
            <div key={t} className="flex gap-4 rounded-2xl border border-border bg-card p-6"><I className="h-7 w-7 shrink-0 text-primary" /><div><h3 className="font-semibold">{t}</h3><p className="text-sm text-muted-foreground">{d}</p></div></div>
          ))}
        </div>
      </section>
    </>
  );
}
