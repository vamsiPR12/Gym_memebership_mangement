import { createFileRoute } from "@tanstack/react-router";
import { Dumbbell } from "lucide-react";
import { gymConfig } from "@/lib/config";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: `${gymConfig.name} — Build a Stronger You` }] }),
  component: Index,
});

function Index() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-6 text-center font-sans">
      <div className="flex items-center gap-3 text-primary">
        <Dumbbell className="h-10 w-10" />
        <span className="font-display text-4xl font-extrabold uppercase italic tracking-wide">
          {gymConfig.name}
        </span>
      </div>
      <h1 className="font-display text-6xl font-extrabold uppercase italic leading-none text-foreground md:text-8xl">
        Build a <span className="text-primary">stronger</span> you
      </h1>
      <p className="max-w-md text-muted-foreground">
        Phase 1 complete — design system ready. The full website arrives in Phase 2.
      </p>
    </main>
  );
}
