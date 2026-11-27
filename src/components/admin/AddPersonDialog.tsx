import { useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { inputCls, btnCls } from "@/components/site/AuthCard";
import { createMember } from "@/lib/members.functions";
import { newMemberSchema } from "@/lib/member-schema";
import { invalidateAdmin } from "@/lib/admin-queries";
import { ProfileFields, fieldLabel } from "./ProfileFields";

export function AddPersonDialog() {
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<"member" | "trainer">("member");
  const [error, setError] = useState<string | null>(null);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const create = useServerFn(createMember);
  const m = useMutation({
    mutationFn: (data: unknown) => create({ data }),
    onSuccess: async (r) => {
      if (!r.ok) return setError(r.error);
      await invalidateAdmin(qc);
      toast.success(role === "trainer" ? "Trainer account created" : "Member account created");
      setOpen(false);
      navigate({ to: "/admin/members/$id", params: { id: r.id } });
    },
    onError: () => setError("Something went wrong. Please try again."),
  });
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const raw = { ...Object.fromEntries(new FormData(e.currentTarget)), role };
    const r = newMemberSchema.safeParse(raw);
    if (!r.success) return setError(r.error.issues[0]?.message ?? "Check the details");
    setError(null);
    m.mutate(raw);
  };
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); setError(null); }}>
      <DialogTrigger asChild>
        <button className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"><UserPlus className="h-4 w-4" /> Add person</button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader><DialogTitle>New account</DialogTitle></DialogHeader>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <div className="flex gap-2" role="radiogroup" aria-label="Account type">
            {(["member", "trainer"] as const).map((r) => (
              <button type="button" key={r} role="radio" aria-checked={role === r} onClick={() => setRole(r)}
                className={`flex-1 rounded-lg border px-3 py-2 text-sm capitalize ${role === r ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"}`}>{r}</button>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label><span className={fieldLabel}>Email *</span><input name="email" type="email" maxLength={255} className={inputCls} /></label>
            <label><span className={fieldLabel}>Temporary password *</span><input name="password" type="text" autoComplete="new-password" placeholder="8+ characters" className={inputCls} /></label>
          </div>
          <ProfileFields />
          {role === "trainer" ? (
            <label className="block"><span className={fieldLabel}>Specialization</span><input name="specialization" maxLength={100} placeholder="e.g. Strength & conditioning" className={inputCls} /></label>
          ) : <input type="hidden" name="specialization" value="" />}
          <p className="text-xs text-muted-foreground">Share the email and temporary password with them. They can change it with "Forgot password" on the login page.</p>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <button disabled={m.isPending} className={btnCls}>{m.isPending ? "Creating…" : `Create ${role}`}</button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
