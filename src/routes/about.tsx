import { createFileRoute } from "@tanstack/react-router";
import { Target, Eye, Award } from "lucide-react";
import { gymConfig } from "@/lib/config";
import { images, facilities } from "@/lib/images";
import { PageHero, SectionTitle } from "@/components/site/ui";

export const Route = createFileRoute("/about")({
  head: () => ({ meta: [{ title: `About — ${gymConfig.name}` }, { name: "description", content: `Our mission, trainers and story at ${gymConfig.name}.` }] }),
  component: About,
});

const trainers = [
  { n: "Head Coach", r: "Strength & conditioning", y: "10+ years" },
  { n: "Senior Trainer", r: "Fat loss & nutrition", y: "7+ years" },
  { n: "Trainer", r: "Functional & mobility", y: "5+ years" },
];

function About() {
  return (
    <>
      <PageHero img={images.trainer} title={<>About <span className="text-primary">us</span></>} text={`${gymConfig.name} is a community-driven gym built to help everyday people train smarter and live stronger.`} />
      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-20 sm:px-6 md:grid-cols-3">
        {[{ I: Target, t: "Our mission", d: "Make expert-led, results-focused training accessible to everyone in our community." },
          { I: Eye, t: "Our vision", d: "Be the most trusted local gym, known for real progress and a welcoming atmosphere." },
          { I: Award, t: "Achievements", d: "500+ members trained, dozens of transformation stories and a 4.8★ member rating." }].map(({ I, t, d }) => (
          <div key={t} className="rounded-2xl border border-border bg-card p-6"><I className="h-8 w-8 text-primary" /><h3 className="mt-4 font-display text-2xl font-bold uppercase italic">{t}</h3><p className="mt-2 text-muted-foreground">{d}</p></div>
        ))}
      </section>
      <section className="bg-secondary py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionTitle eyebrow="Team" title="Meet the trainers">Certified coaches who design your plan and keep you accountable. Trainer profiles become editable by admins in a later phase.</SectionTitle>
          <div className="grid gap-6 md:grid-cols-3">
            {trainers.map((t) => <div key={t.n} className="rounded-2xl border border-border bg-card p-6"><p className="font-display text-2xl font-bold uppercase italic">{t.n}</p><p className="text-primary">{t.r}</p><p className="mt-1 text-sm text-muted-foreground">{t.y} experience</p></div>)}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <SectionTitle eyebrow="Equipment" title="Facilities & equipment" />
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{facilities.map((f) => <li key={f.key} className="rounded-xl border border-border bg-card p-4"><span className="font-semibold">{f.title}</span><p className="text-sm text-muted-foreground">{f.text}</p></li>)}</ul>
      </section>
    </>
  );
}
