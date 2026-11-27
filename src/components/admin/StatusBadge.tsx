import type { DisplayStatus } from "@/lib/member-status";

const styles: Record<DisplayStatus, string> = {
  active: "bg-primary/15 text-primary",
  pending: "bg-secondary text-foreground",
  expired: "bg-destructive/15 text-destructive",
  cancelled: "bg-muted text-muted-foreground",
  none: "bg-muted text-muted-foreground",
  inactive: "bg-muted text-muted-foreground line-through",
};
const labels: Record<DisplayStatus, string> = { active: "Active", pending: "Pending", expired: "Expired", cancelled: "Cancelled", none: "No plan", inactive: "Deactivated" };

export function StatusBadge({ status }: { status: DisplayStatus }) {
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${styles[status]}`}>{labels[status]}</span>;
}
