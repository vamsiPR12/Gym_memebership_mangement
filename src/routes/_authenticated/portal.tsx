import { createFileRoute, redirect } from "@tanstack/react-router";
import { LayoutDashboard } from "lucide-react";
import { DashShell } from "@/components/site/DashShell";

export const Route = createFileRoute("/_authenticated/portal")({
  beforeLoad: ({ context }) => {
    if (!context.roles.includes("member")) throw redirect({ to: context.roles.length ? "/admin" : "/login" });
  },
  component: Portal,
});

function Portal() {
  return (
    <DashShell title="Member Dashboard" nav={[{ to: "/portal", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> }]}>
      <div className="rounded-2xl border border-border bg-card p-6">
        <p className="text-muted-foreground">You're signed in as a member. Your membership, workouts and payments appear here in the next phases.</p>
      </div>
    </DashShell>
  );
}
