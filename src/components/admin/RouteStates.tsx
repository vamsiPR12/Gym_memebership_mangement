import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

export function AdminError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <p className="font-semibold">Couldn't load this page.</p>
      <p className="mt-1 text-sm text-muted-foreground">{error instanceof Error ? error.message : "Unknown error"}</p>
      <button onClick={() => { router.invalidate(); reset(); }} className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Try again</button>
    </div>
  );
}

export function AdminNotFound() {
  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <p className="font-semibold">Not found.</p>
      <Link to="/admin/members" search={{ q: "", status: "all", tab: "members" }} className="mt-3 inline-block text-sm text-primary">Back to members</Link>
    </div>
  );
}
