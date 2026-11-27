import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { gymConfig } from "@/lib/config";
import { images, gallery } from "@/lib/images";
import { PageHero } from "@/components/site/ui";

export const Route = createFileRoute("/gallery")({
  head: () => ({ meta: [{ title: `Gallery — ${gymConfig.name}` }, { name: "description", content: "Photos from inside the gym." }] }),
  component: Gallery,
});

function Gallery() {
  const [idx, setIdx] = useState<number | null>(null);
  const n = gallery.length;
  const go = (d: number) => setIdx((i) => (i === null ? null : (i + d + n) % n));
  return (
    <>
      <PageHero img={images.functional} title={<>Gym <span className="text-primary">gallery</span></>} text="Take a look around before you visit." />
      <section className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-20 sm:px-6 md:grid-cols-3">
        {gallery.map((src, i) => (
          <button key={i} onClick={() => setIdx(i)} className="group overflow-hidden rounded-xl border border-border">
            <img src={src} alt={`Gym photo ${i + 1}`} loading="lazy" width={1536} height={1024} className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-105" />
          </button>
        ))}
      </section>
      {idx !== null && (
        <div role="dialog" aria-label="Photo viewer" className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 p-4" onClick={() => setIdx(null)}
          onKeyDown={(e) => { if (e.key === "Escape") setIdx(null); if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }} tabIndex={-1} ref={(el) => el?.focus()}>
          <button aria-label="Close" className="absolute right-4 top-4 rounded-full border border-border p-2" onClick={() => setIdx(null)}><X /></button>
          <button aria-label="Previous" className="absolute left-4 rounded-full border border-border p-2" onClick={(e) => { e.stopPropagation(); go(-1); }}><ChevronLeft /></button>
          <img src={gallery[idx]} alt={`Gym photo ${idx + 1}`} className="max-h-[85vh] max-w-full rounded-xl" onClick={(e) => e.stopPropagation()} />
          <button aria-label="Next" className="absolute right-4 rounded-full border border-border p-2" onClick={(e) => { e.stopPropagation(); go(1); }}><ChevronRight /></button>
        </div>
      )}
    </>
  );
}
