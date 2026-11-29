import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { gymConfig } from "@/lib/config";
import { getMyRoles, homeFor } from "@/lib/auth-client";
import { AuthLayout, inputCls, btnCls } from "@/components/site/AuthCard";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: `Member Login — ${gymConfig.name}` }, { name: "robots", content: "noindex" }] }),
  component: Login,
});

const schema = z.object({ email: z.string().trim().email("Enter a valid email"), password: z.string().min(1, "Enter your password") });

function Login() {
  const navigate = useNavigate();
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const r = schema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    if (!r.success) return setError(r.error.issues[0]?.message ?? "Check your details");
    setBusy(true); setError(null);
    const { data, error } = await supabase.auth.signInWithPassword(r.data);
    if (error) {
  console.error("[Login] Supabase authentication error:", {
    message: error.message,
    status: error.status,
    code: error.code,
  });
}
    if (error || !data.user) {
      setBusy(false);
      return setError(error?.status === 429 ? "Too many attempts. Please wait a few minutes." : error?.code === "user_banned" ? "This account has been deactivated. Please contact the front desk." : "Incorrect email or password.");
    }
    const roles = await getMyRoles(data.user.id).catch(() => []);
    if (roles.length === 0) {
      await supabase.auth.signOut(); setBusy(false);
      return setError("Your account isn't set up yet. Please contact the front desk.");
    }
    navigate({ to: homeFor(roles), replace: true });
  };

  return (
    <AuthLayout title="Member" accent="login" text="Access your membership, workout plan and latest updates.">
      <h2 className="text-2xl font-semibold">Sign in</h2>
      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
        <input name="email" type="email" autoComplete="email" placeholder="Email address" className={inputCls} />
        <div className="relative">
          <input name="password" type={show ? "text" : "password"} autoComplete="current-password" placeholder="Password" className={inputCls} />
          <button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)} className="absolute right-3 top-3 text-muted-foreground">{show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button>
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <button disabled={busy} className={btnCls}>{busy ? "Signing in…" : "Login"}</button>
        <Link to="/forgot-password" className="block text-center text-sm text-muted-foreground hover:text-primary">Forgot password?</Link>
        <p className="text-center text-xs text-muted-foreground">New member? Accounts are created by the gym — ask at the front desk.</p>
      </form>
    </AuthLayout>
  );
}
