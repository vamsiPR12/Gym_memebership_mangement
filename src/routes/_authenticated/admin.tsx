import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { BarChart3, Dumbbell, LayoutDashboard, Megaphone, Users } from "lucide-react";
import { DashShell, type NavItem } from "@/components/site/DashShell";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: ({ context }) => {
    const staff = context.roles.includes("admin") || context.roles.includes("trainer");
    if (!staff) throw redirect({ to: context.roles.includes("member") ? "/portal" : "/login" });
  },
  component: AdminLayout,
});

function AdminLayout() {
  const { roles } = Route.useRouteContext();
  const nav: NavItem[] = [{ to: "/admin", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> }];
  if (roles.includes("admin")) nav.push({ to: "/admin/members", label: "Members", icon: <Users className="h-4 w-4" /> });
  if (roles.includes("admin")) nav.push({ to: "/admin/reports", label: "Reports", icon: <BarChart3 className="h-4 w-4" /> });
  if (roles.includes("admin")) nav.push({ to: "/admin/announcements", label: "Announcements", icon: <Megaphone className="h-4 w-4" /> });
  nav.push({ to: "/admin/workouts", label: "Workouts", icon: <Dumbbell className="h-4 w-4" /> });
  return (
    <DashShell title={roles.includes("admin") ? "Admin" : "Trainer"} nav={nav}>
      <Outlet />
    </DashShell>
  );
}
