import type { ReactNode } from "react";
import { Link, useNavigate, useRouteContext, type LinkProps } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "./Logo";

export type NavItem = { to: NonNullable<LinkProps["to"]>; label: string; icon: ReactNode };

export function DashShell({ title, nav, children }: { title: string; nav: NavItem[]; children: ReactNode }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user, roles } = useRouteContext({ from: "/_authenticated" });
  const signOut = async () => {
    await qc.cancelQueries(); qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/login", replace: true });
  };
  return (
    <div className="flex min-h-screen bg-background">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-border bg-sidebar p-4 md:flex">
        <Logo />
        <nav className="mt-8 flex-1 space-y-1">
          {nav.map((n) => (
            <Link key={n.to} to={n.to} activeOptions={{ exact: n.to === "/admin" || n.to === "/portal" }} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-sidebar-accent hover:text-foreground" activeProps={{ className: "!bg-primary !text-primary-foreground font-semibold" }}>
              {n.icon}{n.label}
            </Link>
          ))}
        </nav>
        <button onClick={signOut} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:text-foreground"><LogOut className="h-4 w-4" /> Logout</button>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex h-16 items-center justify-between border-b border-border px-4 sm:px-6">
          <h1 className="truncate text-xl font-bold">{title}</h1>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-muted-foreground sm:inline">{user.email}</span>
            <span className="rounded-full bg-secondary px-2 py-0.5 text-xs capitalize text-primary">{roles[0] ?? "user"}</span>
            <button onClick={signOut} aria-label="Logout" className="md:hidden"><LogOut className="h-4 w-4" /></button>
          </div>
        </header>
        <main className="p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
