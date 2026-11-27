import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Lock, Mail } from "lucide-react";
import { gymConfig } from "@/lib/config";
import { images } from "@/lib/images";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: `Member Login — ${gymConfig.name}` }, { name: "robots", content: "noindex" }] }),
  component: Login,
});

function Login() {
  return (
    <section className="relative isolate overflow-hidden">
      <img src={images.trainer} alt="" fetchPriority="high" width={1312} height={1199} className="absolute inset-0 -z-10 size-full object-cover opacity-30" />
      <div className="mx-auto grid min-h-[75vh] max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 md:grid-cols-2">
        <div>
          <Link to="/" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"><ArrowLeft className="h-4 w-4" /> Back to home</Link>
          <h1 className="font-display text-6xl font-extrabold uppercase italic leading-none md:text-7xl">Member<br /><span className="text-primary">login</span></h1>
          <p className="mt-4 max-w-sm text-muted-foreground">Access your membership, workout plan and latest updates.</p>
        </div>
        <div className="rounded-2xl border border-border bg-card/90 p-8 backdrop-blur">
          <h2 className="text-2xl font-semibold">Sign in</h2>
          <div className="mt-6 space-y-4">
            <label className="flex items-center gap-3 rounded-lg border border-input bg-secondary px-4 py-3"><Mail className="h-4 w-4 text-muted-foreground" /><input disabled placeholder="Email address" className="w-full bg-transparent text-sm outline-hidden" /></label>
            <label className="flex items-center gap-3 rounded-lg border border-input bg-secondary px-4 py-3"><Lock className="h-4 w-4 text-muted-foreground" /><input disabled type="password" placeholder="Password" className="w-full bg-transparent text-sm outline-hidden" /></label>
            <button disabled className="w-full rounded-lg bg-primary px-4 py-3 font-semibold text-primary-foreground opacity-60">Login</button>
            <p className="text-center text-xs text-muted-foreground">Sign-in is switched on in Phase 4. Member accounts are created by the gym admin.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
