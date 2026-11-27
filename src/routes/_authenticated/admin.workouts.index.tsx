import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { workoutRosterQuery } from "@/lib/workout-queries";
import { fmtDate } from "@/lib/dates";
import { AdminError, AdminNotFound } from "@/components/admin/RouteStates";

export const Route = createFileRoute("/_authenticated/admin/workouts/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(workoutRosterQuery(context.user.id, context.roles.includes("admin"))),
  component: Roster,
  errorComponent: AdminError,
  notFoundComponent: AdminNotFound,
});

function Roster() {
  const { user, roles } = Route.useRouteContext();
  const isAdmin = roles.includes("admin");
  const { data } = useSuspenseQuery(workoutRosterQuery(user.id, isAdmin));
  return (
    <section className="rounded-2xl border border-border bg-card">
      <div className="border-b border-border p-5">
        <h2 className="font-semibold">Workout plans</h2>
        <p className="text-sm text-muted-foreground">{isAdmin ? "All members" : "Members assigned to you"}</p>
      </div>
      {data.length === 0 ? <p className="p-5 text-sm text-muted-foreground">{isAdmin ? "No members yet." : "No members are assigned to you yet. An admin can assign members from their profile."}</p> : (
        <ul className="divide-y divide-border">
          {data.map((m) => (
            <li key={m.id}>
              <Link to="/admin/workouts/$memberId" params={{ memberId: m.id }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4 hover:bg-secondary/50">
                <div className="min-w-0">
                  <p className="truncate font-medium">{m.name} <span className="text-xs text-muted-foreground">{m.code}</span></p>
                  <p className="truncate text-xs text-muted-foreground">{m.plan ? `${m.plan.name} · updated ${fmtDate(m.plan.updated_at)}` : "No plan yet"}</p>
                </div>
                <span className="shrink-0 text-sm text-primary">{m.plan ? "Edit" : "Create plan"}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
