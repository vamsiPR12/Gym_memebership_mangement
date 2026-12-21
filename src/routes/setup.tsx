import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { gymConfig } from "@/lib/config";
import { getSetupState, createFirstAdmin } from "@/lib/setup.functions";
import { AuthLayout, inputCls, btnCls } from "@/components/site/AuthCard";

export const Route = createFileRoute("/setup")({
  head: () => ({ meta: [{ title: `Setup — ${gymConfig.name}` }, { name: "robots", content: "noindex" }] }),
  loader: () => getSetupState(),
  component: Setup,
});

function Setup() {
  const { needsSetup } = Route.useLoaderData();
  const create = useServerFn(createFirstAdmin);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const r = await create({ data: { fullName: String(fd.get("fullName")), email: String(fd.get("email")), password: String(fd.get("password")), setupCode: String(fd.get("setupCode")) } });
      setMsg(r.ok ? { ok: true, text: "Admin account created. You can now log in." } : { ok: false, text: r.error });
    } catch (error) {
  console.error("[Setup form] Account creation failed:", error);
  setMsg({
    ok: false,
    text: "Account creation failed. Check the server terminal for details.",
  });
    }
    setBusy(false);
  };
  return (
    <AuthLayout title="Gym" accent="setup" text="Create the first admin account. This page works only once.">
      {!needsSetup || msg?.ok ? (
        <div className="space-y-4"><p className="text-muted-foreground">{msg?.text ?? "Setup is complete."}</p><Link to="/login" className={`${btnCls} block text-center`}>Go to login</Link></div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <input
  name="fullName"
  placeholder="Full name"
  className={inputCls}
  maxLength={100}
  minLength={2}
  required
/>

<input
  name="email"
  type="email"
  placeholder="Admin email"
  className={inputCls}
  maxLength={255}
  required
/>

<input
  name="password"
  type="password"
  autoComplete="new-password"
  placeholder="Password (8+ characters)"
  className={inputCls}
  minLength={8}
  maxLength={72}
  required
/>
          <input name="setupCode" type="password" autoComplete="off" placeholder="Setup code" className={inputCls} maxLength={200} required />
          {msg && <p role="alert" className="text-sm text-destructive">{msg.text}</p>}
          <button disabled={busy} className={btnCls}>{busy ? "Creating…" : "Create admin"}</button>
        </form>
      )}
    </AuthLayout>
  );
}
