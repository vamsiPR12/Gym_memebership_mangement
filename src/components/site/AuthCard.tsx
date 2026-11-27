import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { images } from "@/lib/images";

export function AuthLayout({ title, accent, text, children }: { title: string; accent: string; text: string; children: ReactNode }) {
  return (
    <section className="relative isolate overflow-hidden">
      <img src={images.trainer} alt="" fetchPriority="high" width={1312} height={1199} className="absolute inset-0 -z-10 size-full object-cover opacity-30" />
      <div className="mx-auto grid min-h-[75vh] max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 md:grid-cols-2">
        <div>
          <Link to="/" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"><ArrowLeft className="h-4 w-4" /> Back to home</Link>
          <h1 className="font-display text-6xl font-extrabold uppercase italic leading-none md:text-7xl">{title}<br /><span className="text-primary">{accent}</span></h1>
          <p className="mt-4 max-w-sm text-muted-foreground">{text}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card/90 p-8 backdrop-blur">{children}</div>
      </div>
    </section>
  );
}

export const inputCls = "w-full rounded-lg border border-input bg-secondary px-4 py-3 text-sm outline-hidden focus:border-primary";
export const btnCls = "w-full rounded-lg bg-primary px-4 py-3 font-semibold text-primary-foreground transition hover:bg-accent disabled:opacity-60";
