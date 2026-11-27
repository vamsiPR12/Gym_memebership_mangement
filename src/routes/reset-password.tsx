import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { gymConfig } from "@/lib/config";
import { AuthLayout, inputCls, btnCls } from "@/components/site/AuthCard";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: `Set new password — ${gymConfig.name}` }, { name: "robots", content: "noindex" }] }),
  component: Reset,
});

function Reset() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (window.location.hash.includes("type=recovery")) setReady(true);
    const { data } = supabase.auth.onAuthStateChange((ev) => { if (ev === "PASSWORD_RECOVERY") setReady(true); });
    return () => data.subscription.unsubscribe();
  }, []);
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const p = String(fd.get("password") ?? ""), c = String(fd.get("confirm") ?? "");
    if (p.length < 8) return setError("Use at least 8 characters");
    if (p !== c) return setError("Passwords don't match");
    const { error } = await supabase.auth.updateUser({ password: p });
    if (error) return setError(error.message);
    await supabase.auth.signOut();
    setDone(true);
    setTimeout(() => navigate({ to: "/login" }), 1500);
  };
  return (
    <AuthLayout title="New" accent="password" text="Choose a strong password you don't use elsewhere.">
      {done ? <p className="text-primary">Password updated. Taking you to login…</p> : !ready ? (
        <p className="text-muted-foreground">Open this page from the reset link in your email.</p>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <input name="password" type="password" autoComplete="new-password" placeholder="New password" className={inputCls} />
          <input name="confirm" type="password" autoComplete="new-password" placeholder="Confirm password" className={inputCls} />
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <button className={btnCls}>Update password</button>
        </form>
      )}
    </AuthLayout>
  );
}
