import { createFileRoute, redirect } from "@tanstack/react-router";
import { LayoutDashboard } from "lucide-react";
import { DashShell } from "@/components/site/DashShell";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: ({ context }) => {
    const staff = context.roles.includes("admin") || context.roles.includes("trainer");
    if (!staff) throw redirect({ to: context.roles.includes("member") ? "/portal" : "/login" });
  },
  component: Admin,
});

function Admin() {
  return (
    <DashShell title="Admin Dashboard" nav={[{ to: "/admin", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> }]}>
      <div className="rounded-2xl border border-border bg-card p-6">
        <p className="text-muted-foreground">You're signed in as staff. Member management, payments and reports arrive in Phase 5 onwards.</p>
      </div>
    </DashShell>
  );
}
