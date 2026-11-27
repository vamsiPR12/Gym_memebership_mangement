import { createFileRoute } from "@tanstack/react-router";
import { gymConfig } from "@/lib/config";
import { images, facilities } from "@/lib/images";
import { PageHero } from "@/components/site/ui";

export const Route = createFileRoute("/facilities")({
  head: () => ({ meta: [{ title: `Facilities — ${gymConfig.name}` }, { name: "description", content: "Strength, cardio, free weights, functional training, personal training and lockers." }] }),
  component: Facilities,
});

function Facilities() {
  return (
    <>
      <PageHero img={images.strength} title={<>Our <span className="text-primary">facilities</span></>} text="Everything you need to train hard, recover well and keep progressing." />
      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-20 sm:px-6 md:grid-cols-2">
        {facilities.map((f) => (
          <article key={f.key} className="group overflow-hidden rounded-2xl border border-border bg-card">
            <img src={f.img} alt={f.title} loading="lazy" width={1536} height={1024} className="aspect-[16/10] w-full object-cover transition duration-500 group-hover:scale-105" />
            <div className="p-6"><h2 className="font-display text-3xl font-bold uppercase italic">{f.title}</h2><p className="mt-2 text-muted-foreground">{f.text}</p></div>
          </article>
        ))}
      </section>
    </>
  );
}
