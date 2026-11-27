import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { activePlanQuery, workoutRosterQuery } from "@/lib/workout-queries";
import { WorkoutEditor } from "@/components/admin/WorkoutEditor";
import { AdminError, AdminNotFound } from "@/components/admin/RouteStates";
import { notFound } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/admin/workouts/$memberId")({
  loader: async ({ context, params }) => {
    const roster = await context.queryClient.ensureQueryData(workoutRosterQuery(context.user.id, context.roles.includes("admin")));
    if (!roster.some((m) => m.id === params.memberId)) throw notFound();
    await context.queryClient.ensureQueryData(activePlanQuery(params.memberId));
  },
  component: EditPlan,
  errorComponent: AdminError,
  notFoundComponent: AdminNotFound,
});

function EditPlan() {
  const { memberId } = Route.useParams();
  const { user, roles } = Route.useRouteContext();
  const { data: roster } = useSuspenseQuery(workoutRosterQuery(user.id, roles.includes("admin")));
  const { data: plan } = useSuspenseQuery(activePlanQuery(memberId));
  const member = roster.find((m) => m.id === memberId);
  return (
    <div className="space-y-6">
      <Link to="/admin/workouts" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary"><ArrowLeft className="h-4 w-4" /> Back</Link>
      <div>
        <h2 className="text-2xl font-bold">{member?.name ?? "Member"}</h2>
        <p className="text-sm text-muted-foreground">{plan ? "Saving creates a new version; past completions are kept." : "No plan yet — build one below."}</p>
      </div>
      <WorkoutEditor key={plan?.id ?? "new"} memberId={memberId} plan={plan} />
    </div>
  );
}
