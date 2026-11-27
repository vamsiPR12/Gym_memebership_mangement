import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { MapPin, Phone, Mail, Clock, Send } from "lucide-react";
import { gymConfig } from "@/lib/config";
import { images } from "@/lib/images";
import { PageHero } from "@/components/site/ui";

export const Route = createFileRoute("/contact")({
  head: () => ({ meta: [{ title: `Contact — ${gymConfig.name}` }, { name: "description", content: "Address, phone, opening hours and enquiry form." }] }),
  component: Contact,
});

const schema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  phone: z.string().trim().regex(/^[0-9+\s-]{7,15}$/, "Enter a valid phone number"),
  message: z.string().trim().min(1, "Message is required").max(1000),
});

function Contact() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const r = schema.safeParse(Object.fromEntries(fd));
    if (!r.success) {
      setErrors(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    setErrors({});
    const body = `Name: ${r.data.name}\nPhone: ${r.data.phone}\n\n${r.data.message}`;
    window.location.href = `mailto:${gymConfig.email}?subject=${encodeURIComponent("Gym enquiry")}&body=${encodeURIComponent(body)}`;
  };
  const field = "w-full rounded-lg border border-input bg-secondary px-4 py-3 text-sm outline-hidden focus:border-primary";
  return (
    <>
      <PageHero img={images.cardio} title={<>Get in <span className="text-primary">touch</span></>} text="Questions about memberships or training? We're happy to help." />
      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 md:grid-cols-2">
        <div className="space-y-5">
          {[{ I: MapPin, h: "Address", v: gymConfig.address }, { I: Phone, h: "Phone", v: gymConfig.phone }, { I: Mail, h: "Email", v: gymConfig.email }].map(({ I, h, v }) => (
            <div key={h} className="flex gap-4 rounded-2xl border border-border bg-card p-5"><I className="h-6 w-6 shrink-0 text-primary" /><div className="min-w-0"><p className="font-semibold">{h}</p><p className="break-words text-muted-foreground">{v}</p></div></div>
          ))}
          <div className="flex gap-4 rounded-2xl border border-border bg-card p-5"><Clock className="h-6 w-6 shrink-0 text-primary" /><div><p className="font-semibold">Opening hours</p>{gymConfig.hours.map((h) => <p key={h.days} className="text-muted-foreground">{h.days}: {h.time}</p>)}</div></div>
          <a href={gymConfig.mapUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground hover:bg-accent"><MapPin className="h-4 w-4" /> Get directions</a>
        </div>
        <form onSubmit={onSubmit} noValidate className="space-y-4 rounded-2xl border border-border bg-card p-6">
          <h2 className="font-display text-3xl font-bold uppercase italic">Send an enquiry</h2>
          {(["name", "phone"] as const).map((n) => (
            <div key={n}><input name={n} placeholder={n === "name" ? "Your name" : "Phone number"} className={field} maxLength={n === "name" ? 100 : 15} />{errors[n] && <p className="mt-1 text-xs text-destructive">{errors[n]}</p>}</div>
          ))}
          <div><textarea name="message" rows={5} placeholder="How can we help?" className={field} maxLength={1000} />{errors["message"] && <p className="mt-1 text-xs text-destructive">{errors["message"]}</p>}</div>
          <button className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground hover:bg-accent"><Send className="h-4 w-4" /> Send message</button>
          <p className="text-xs text-muted-foreground">Opens your email app with the message ready to send.</p>
        </form>
      </section>
    </>
  );
}
