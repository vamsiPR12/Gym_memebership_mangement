import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { adminExists, claimFirstAdmin } from "./setup.server";
import { setupTokenOk } from "./setup-token";

export const getSetupState = createServerFn({ method: "GET" }).handler(async () => ({ needsSetup: !(await adminExists()) }));

const schema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(255),
  password: z.string().min(8).max(72),
  setupCode: z.string().max(200),
});

// Only works while no admin exists and with the server's SETUP_TOKEN; afterwards admins create all accounts.
export const createFirstAdmin = createServerFn({ method: "POST" })
  .inputValidator((d) => schema.parse(d))
  .handler(async ({ data }) => {
    if (await adminExists()) return { ok: false as const, error: "Setup is already complete." };
    if (!setupTokenOk(process.env["SETUP_TOKEN"], data.setupCode)) return { ok: false as const, error: "That setup code isn't right. It is the SETUP_TOKEN value set on the server." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: data.email, password: data.password, email_confirm: true, user_metadata: { full_name: data.fullName },
    });
    if (error || !created.user) {
      console.error(error);
      return { ok: false as const, error: error?.message ?? "Could not create the account." };
    }
    const { error: roleErr } = await claimFirstAdmin(created.user.id);
    if (roleErr) {
      console.error(roleErr);
      await supabaseAdmin.auth.admin.deleteUser(created.user.id);
      return { ok: false as const, error: "Could not assign the admin role." };
    }
    await supabaseAdmin.from("audit_logs").insert({ actor_id: created.user.id, action: "setup.first_admin", entity: "user", entity_id: created.user.id });
    return { ok: true as const };
  });
