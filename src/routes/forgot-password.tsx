import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { gymConfig } from "@/lib/config";
import { AuthLayout, inputCls, btnCls } from "@/components/site/AuthCard";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [{ title: `Forgot password — ${gymConfig.name}` }, { name: "robots", content: "noindex" }] }),
  component: Forgot,
});

function Forgot() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const r = z.string().trim().email().safeParse(new FormData(e.currentTarget).get("email"));
    if (!r.success) return setError("Enter a valid email");
    setBusy(true); setError(null);
    await supabase.auth.resetPasswordForEmail(r.data, { redirectTo: `${window.location.origin}/reset-password` });
    setBusy(false); setSent(true); // same message whether or not the email exists
  };
  return (
    <AuthLayout title="Reset" accent="password" text="We'll email you a link to choose a new password.">
      {sent ? (
        <p className="text-muted-foreground">If an account exists for that email, a reset link is on its way. Check your inbox and spam folder.</p>
      ) : (
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <h2 className="text-2xl font-semibold">Forgot password</h2>
          <input name="email" type="email" placeholder="Email address" className={inputCls} />
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <button disabled={busy} className={btnCls}>{busy ? "Sending…" : "Send reset link"}</button>
        </form>
      )}
      <Link to="/login" className="mt-4 block text-center text-sm text-muted-foreground hover:text-primary">Back to login</Link>
    </AuthLayout>
  );
}
