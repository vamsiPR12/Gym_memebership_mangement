import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Dumbbell, MapPin, Phone, Mail, Clock, Quote, Users, Snowflake, Lock, Car, Wifi } from "lucide-react";
import { gymConfig } from "@/lib/config";
import { useSuspenseQuery } from "@tanstack/react-query";
import { plansQuery } from "@/lib/public-data.functions";
import { images, facilities, gallery } from "@/lib/images";
import { SectionTitle, PlanCard } from "@/components/site/ui";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: `${gymConfig.name} — Build a Stronger You` }, { name: "description", content: "Premium gym with expert trainers, modern equipment and flexible membership plans." }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(plansQuery),
  component: Index,
});

const perks = [
  { I: Dumbbell, t: "Modern Equipment" }, { I: Users, t: "Expert Trainers" }, { I: Snowflake, t: "AC Gym" },
  { I: Lock, t: "Locker & Shower" }, { I: Car, t: "Parking" }, { I: Wifi, t: "Free Wi-Fi" },
];
const testimonials = [
  { n: "Rahul S.", t: "Lost 12 kg in six months. The trainers actually track your progress and push you the right way." },
  { n: "Pooja D.", t: "Clean, well-equipped and never feels crowded. The best gym community I've been part of." },
  { n: "Arjun P.", t: "The personalised workout plan changed how I train. Strength numbers are up across the board." },
];

function Index() {
  const { data: plans } = useSuspenseQuery(plansQuery);
  return (
    <>
      <section className="relative isolate overflow-hidden">
        <img src={images.hero} alt="Athlete lifting a dumbbell" fetchPriority="high" width={1672} height={940} className="absolute inset-0 -z-10 size-full object-cover object-right" />
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-background via-background/75 to-transparent" />
        <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 md:py-36">
          <h1 className="font-display text-6xl font-extrabold uppercase italic leading-[0.9] md:text-8xl">
            Build a<br />stronger<br /><span className="text-primary">you</span>
          </h1>
          <p className="mt-6 max-w-md text-lg text-muted-foreground">Modern training, expert guidance and a supportive fitness community — everything you need to reach your goals.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/facilities" className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground transition hover:bg-accent">Explore Gym <ArrowRight className="h-4 w-4" /></Link>
            <Link to="/login" className="rounded-lg border border-border bg-background/50 px-6 py-3 font-semibold transition hover:border-primary hover:text-primary">Member Login</Link>
          </div>
        </div>
      </section>

      <section className="border-y border-border bg-secondary">
        <div className="mx-auto grid max-w-7xl grid-cols-3 gap-4 px-4 py-6 sm:px-6 md:grid-cols-6">
          {perks.map(({ I, t }) => <div key={t} className="flex flex-col items-center gap-2 text-center text-xs text-muted-foreground"><I className="h-6 w-6 text-primary" />{t}</div>)}
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 md:grid-cols-2">
        <div>
          <SectionTitle eyebrow="About us" title={<>Your local <span className="text-primary">fitness hub</span></>}>
            {gymConfig.name} is a modern fitness center built for anyone who wants to get stronger, fitter and healthier. We combine top equipment, expert trainers and a motivating environment.
          </SectionTitle>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {gymConfig.stats.map((s) => <div key={s.label} className="rounded-xl border border-border bg-card p-4"><p className="text-2xl font-bold text-primary">{s.value}</p><p className="text-xs text-muted-foreground">{s.label}</p></div>)}
          </div>
          <Link to="/about" className="mt-6 inline-flex items-center gap-2 font-semibold text-primary hover:underline">More about us <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <img src={images.trainer} alt="Trainer coaching a member" loading="lazy" width={1312} height={1199} className="aspect-[4/3] w-full rounded-2xl border border-border object-cover" />
      </section>

      <section className="bg-secondary py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionTitle eyebrow="Facilities" title="Our facilities" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {facilities.map((f) => (
              <Link to="/facilities" key={f.key} className="group overflow-hidden rounded-2xl border border-border bg-card">
                <img src={f.img} alt={f.title} loading="lazy" width={1536} height={1024} className="aspect-[3/2] w-full object-cover transition duration-500 group-hover:scale-105" />
                <div className="p-5"><h3 className="font-display text-xl font-bold uppercase italic">{f.title}</h3><p className="mt-1 text-sm text-muted-foreground">{f.text}</p></div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <SectionTitle eyebrow="Membership" title="Choose your plan">Simple pricing, no hidden fees. Visit the front desk or contact us to join.</SectionTitle>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{plans.map((p) => <PlanCard key={p.id} plan={p} />)}</div>
      </section>

      <section className="bg-secondary py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex items-end justify-between"><SectionTitle eyebrow="Gallery" title="Inside the gym" /><Link to="/gallery" className="mb-10 hidden items-center gap-2 font-semibold text-primary sm:inline-flex">View all <ArrowRight className="h-4 w-4" /></Link></div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {gallery.slice(0, 4).map((src, i) => <img key={i} src={src} alt="Gym interior" loading="lazy" width={1536} height={1024} className="aspect-square w-full rounded-xl border border-border object-cover" />)}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <SectionTitle eyebrow="Testimonials" title="What members say" />
        <div className="grid gap-6 md:grid-cols-3">
          {testimonials.map((t) => <figure key={t.n} className="rounded-2xl border border-border bg-card p-6"><Quote className="h-6 w-6 text-primary" /><blockquote className="mt-3 text-muted-foreground">{t.t}</blockquote><figcaption className="mt-4 font-semibold">{t.n}</figcaption></figure>)}
        </div>
      </section>

      <section className="border-t border-border bg-secondary">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:px-6 md:grid-cols-4">
          {[{ I: MapPin, h: "Find us", v: gymConfig.address }, { I: Phone, h: "Call us", v: gymConfig.phone }, { I: Mail, h: "Email", v: gymConfig.email }, { I: Clock, h: "Gym timings", v: gymConfig.hours.map((h) => `${h.days}: ${h.time}`).join(" · ") }].map(({ I, h, v }) => (
            <div key={h} className="flex gap-3"><I className="mt-1 h-5 w-5 shrink-0 text-primary" /><div className="min-w-0"><p className="font-display font-bold uppercase italic">{h}</p><p className="text-sm text-muted-foreground">{v}</p></div></div>
          ))}
        </div>
      </section>
    </>
  );
}
