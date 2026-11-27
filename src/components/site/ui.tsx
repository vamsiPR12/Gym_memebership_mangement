import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { formatINR, type Plan } from "@/lib/config";

export function SectionTitle({ eyebrow, title, children }: { eyebrow?: string; title: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-10 max-w-2xl">
      {eyebrow && <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-primary">{eyebrow}</p>}
      <h2 className="font-display text-4xl font-extrabold uppercase italic leading-none md:text-5xl">{title}</h2>
      {children && <p className="mt-4 text-muted-foreground">{children}</p>}
    </div>
  );
}

export function PageHero({ title, text, img }: { title: ReactNode; text: string; img: string }) {
  return (
    <section className="relative isolate overflow-hidden border-b border-border">
      <img src={img} alt="" fetchPriority="high" width={1536} height={1024} className="absolute inset-0 -z-10 size-full object-cover opacity-35" />
      <div className="absolute inset-0 -z-10 bg-linear-to-r from-background via-background/80 to-transparent" />
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 md:py-28">
        <h1 className="font-display text-5xl font-extrabold uppercase italic leading-none md:text-7xl">{title}</h1>
        <p className="mt-4 max-w-xl text-lg text-muted-foreground">{text}</p>
      </div>
    </section>
  );
}

export function PlanCard({ plan }: { plan: Plan }) {
  return (
    <div className={`relative flex flex-col rounded-2xl border p-6 transition hover:-translate-y-1 ${plan.popular ? "border-primary bg-primary/10" : "border-border bg-card"}`}>
      {plan.popular && <span className="absolute -top-3 left-6 rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground">Most Popular</span>}
      <h3 className="font-display text-2xl font-bold uppercase italic">{plan.name}</h3>
      <p className="text-sm text-muted-foreground">{plan.days} days</p>
      <p className="mt-4 text-4xl font-bold text-primary">{formatINR(plan.price)}</p>
      <ul className="my-6 flex-1 space-y-2 text-sm">
        {plan.features.map((f) => <li key={f} className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-primary" />{f}</li>)}
      </ul>
      <Link to="/contact" className={`rounded-lg px-4 py-2.5 text-center text-sm font-semibold transition ${plan.popular ? "bg-primary text-primary-foreground hover:bg-accent" : "border border-border hover:border-primary hover:text-primary"}`}>Enquire now</Link>
    </div>
  );
}
