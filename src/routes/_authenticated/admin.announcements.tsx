import { createFileRoute, redirect } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { adminAnnouncementsQuery } from "@/lib/announcement-queries";
import { saveAnnouncement, setAnnouncementStatus } from "@/lib/announcements.functions";
import { announcementSchema } from "@/lib/announcement-schema";
import { fmtDate } from "@/lib/dates";
import { btnCls, inputCls } from "@/components/site/AuthCard";
import { AdminError, AdminNotFound } from "@/components/admin/RouteStates";

export const Route = createFileRoute("/_authenticated/admin/announcements")({
  beforeLoad: ({ context }) => { if (!context.roles.includes("admin")) throw redirect({ to: "/admin" }); },
  loader: ({ context }) => context.queryClient.ensureQueryData(adminAnnouncementsQuery),
  component: Announcements,
  errorComponent: AdminError,
  notFoundComponent: AdminNotFound,
});

const badge: Record<string, string> = { draft: "bg-secondary text-foreground", published: "bg-primary/15 text-primary", archived: "bg-muted text-muted-foreground" };
const smallBtn = "rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:border-primary hover:text-primary disabled:opacity-60";

function Announcements() {
  const { data } = useSuspenseQuery(adminAnnouncementsQuery);
  const qc = useQueryClient();
  const [editing, setEditing] = useState<{ id: string | null; title: string; body: string }>({ id: null, title: "", body: "" });
  const [error, setError] = useState<string | null>(null);
  const save = useServerFn(saveAnnouncement);
  const setStatus = useServerFn(setAnnouncementStatus);
  const refresh = () => qc.invalidateQueries({ queryKey: ["announcements"] });
  const saveM = useMutation({
    mutationFn: (d: unknown) => save({ data: d }),
    onSuccess: async (r, d) => {
      if (!r.ok) return setError(r.error);
      await refresh();
      toast.success((d as { publish: boolean }).publish ? "Announcement published" : "Draft saved");
      setEditing({ id: null, title: "", body: "" });
    },
    onError: () => setError("Something went wrong. Please try again."),
  });
  const statusM = useMutation({
    mutationFn: (d: { id: string; status: "draft" | "published" | "archived" }) => setStatus({ data: d }),
    onSuccess: async (r) => { if (!r.ok) { toast.error(r.error); return; } await refresh(); toast.success("Updated"); },
    onError: () => toast.error("Something went wrong. Please try again."),
  });
  const submit = (publish: boolean) => (e?: FormEvent) => {
    e?.preventDefault();
    const raw = { ...editing, publish };
    const r = announcementSchema.safeParse(raw);
    if (!r.success) return setError(r.error.issues[0]?.message ?? "Check the details");
    setError(null);
    saveM.mutate(r.data);
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <form onSubmit={submit(true)} noValidate className="space-y-4 rounded-2xl border border-border bg-card p-5 xl:self-start">
        <h2 className="font-semibold">{editing.id ? "Edit announcement" : "New announcement"}</h2>
        <label className="block text-sm">Title<input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} maxLength={120} className={`${inputCls} mt-1`} /></label>
        <label className="block text-sm">Message<textarea value={editing.body} onChange={(e) => setEditing({ ...editing, body: e.target.value })} rows={6} maxLength={4000} className={`${inputCls} mt-1`} /></label>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="grid gap-2 sm:grid-cols-2">
          <button type="button" disabled={saveM.isPending} onClick={() => submit(false)()} className="rounded-lg border border-border px-4 py-3 text-sm font-semibold hover:border-primary disabled:opacity-60">Save draft</button>
          <button disabled={saveM.isPending} className={btnCls}>{saveM.isPending ? "Saving…" : "Publish"}</button>
        </div>
        {editing.id && <button type="button" onClick={() => setEditing({ id: null, title: "", body: "" })} className="text-sm text-muted-foreground hover:text-foreground">Cancel editing</button>}
      </form>

      <section className="rounded-2xl border border-border bg-card">
        <h2 className="border-b border-border p-5 font-semibold">All announcements</h2>
        {data.length === 0 ? <p className="p-5 text-sm text-muted-foreground">Nothing yet. Write your first announcement.</p> : (
          <ul className="divide-y divide-border">
            {data.map((a) => (
              <li key={a.id} className="space-y-2 p-5">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <p className="min-w-0 truncate font-medium">{a.title}</p>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${badge[a.status]}`}>{a.status}</span>
                </div>
                <p className="line-clamp-2 text-sm text-muted-foreground">{a.body}</p>
                <p className="text-xs text-muted-foreground">{a.published_at ? `Published ${fmtDate(a.published_at)} · read by ${a.reads}` : `Created ${fmtDate(a.created_at)}`}</p>
                <div className="flex flex-wrap gap-2">
                  <button className={smallBtn} onClick={() => { setEditing({ id: a.id, title: a.title, body: a.body }); setError(null); }}>Edit</button>
                  {a.status !== "published" && <button className={smallBtn} disabled={statusM.isPending} onClick={() => statusM.mutate({ id: a.id, status: "published" })}>Publish</button>}
                  {a.status === "published" && <button className={smallBtn} disabled={statusM.isPending} onClick={() => statusM.mutate({ id: a.id, status: "archived" })}>Archive</button>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
