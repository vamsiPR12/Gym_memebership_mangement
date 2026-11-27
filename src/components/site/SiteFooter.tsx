import { Link } from "@tanstack/react-router";
import { Facebook, Instagram, Youtube } from "lucide-react";
import { gymConfig } from "@/lib/config";
import { Logo } from "./Logo";
import { navLinks } from "./SiteHeader";

export function SiteFooter() {
  const s = gymConfig.socials;
  return (
    <footer className="border-t border-border bg-secondary">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-xs text-sm text-muted-foreground">Modern training, expert guidance and a supportive fitness community.</p>
          <div className="flex gap-3">
            {[{ h: s.instagram, I: Instagram, l: "Instagram" }, { h: s.facebook, I: Facebook, l: "Facebook" }, { h: s.youtube, I: Youtube, l: "YouTube" }].map(({ h, I, l }) => (
              <a key={l} href={h} target="_blank" rel="noreferrer" aria-label={l} className="rounded-lg border border-border p-2 text-muted-foreground transition hover:border-primary hover:text-primary"><I className="h-4 w-4" /></a>
            ))}
          </div>
        </div>
        <div>
          <h4 className="mb-3 font-display text-lg font-bold uppercase italic">Explore</h4>
          <ul className="grid grid-cols-2 gap-2 text-sm text-muted-foreground">
            {navLinks.map((l) => <li key={l.to}><Link to={l.to} className="hover:text-primary">{l.label}</Link></li>)}
          </ul>
        </div>
        <div className="text-sm text-muted-foreground">
          <h4 className="mb-3 font-display text-lg font-bold uppercase italic text-foreground">Visit us</h4>
          <p>{gymConfig.address}</p>
          <p className="mt-2">{gymConfig.phone} · {gymConfig.email}</p>
          {gymConfig.hours.map((h) => <p key={h.days} className="mt-1">{h.days}: {h.time}</p>)}
        </div>
      </div>
      <p className="border-t border-border py-5 text-center text-xs text-muted-foreground">© {new Date().getFullYear()} {gymConfig.name}. All rights reserved.</p>
    </footer>
  );
}
