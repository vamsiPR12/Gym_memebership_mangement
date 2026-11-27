import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { newMemberSchema, updateMemberSchema } from "./member-schema";
import { assertAdmin } from "./members.server";

export const createMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => newMemberSchema.parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: data.email, password: data.password, email_confirm: true, user_metadata: { full_name: data.fullName },
    });
    if (error || !created.user) {
      console.error(error);
      const exists = /already|registered|exists/i.test(error?.message ?? "");
      const weak = /weak|easy to guess|pwned|password/i.test(error?.message ?? "");
      return {
        ok: false as const,
        error: exists ? "An account with this email already exists."
          : weak ? "That temporary password is too common and easy to guess. Choose a stronger one (mix words, numbers and symbols)."
          : "Could not create the account.",
      };
    }
    const id = created.user.id;
    const fail = async (msg: string, e: unknown) => {
      console.error(e);
      await supabaseAdmin.auth.admin.deleteUser(id);
      return { ok: false as const, error: msg };
    };
    const { error: pErr } = await supabaseAdmin.from("profiles").update({
      full_name: data.fullName, phone: data.phone, date_of_birth: data.dateOfBirth, gender: data.gender,
      address: data.address, emergency_contact: data.emergencyContact,
    }).eq("id", id);
    if (pErr) return fail("Could not save the profile.", pErr);
    const { error: rErr } = await supabaseAdmin.from("user_roles").insert({ user_id: id, role: data.role });
    if (rErr) return fail("Could not assign the role.", rErr);
    if (data.role === "trainer") {
      const { error: tErr } = await supabaseAdmin.from("trainers").insert({ profile_id: id, specialization: data.specialization });
      if (tErr) return fail("Could not create the trainer record.", tErr);
    }
    await supabaseAdmin.from("audit_logs").insert({
      actor_id: context.userId, action: `${data.role}.create`, entity: "profile", entity_id: id,
      after: { full_name: data.fullName, email: data.email, role: data.role },
    });
    return { ok: true as const, id };
  });

export const updateMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => updateMemberSchema.parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    if (data.id === context.userId && !data.isActive) return { ok: false as const, error: "You can't deactivate your own account." };
    const { data: before, error: bErr } = await context.supabase.from("profiles").select("*").eq("id", data.id).maybeSingle();
    if (bErr || !before) return { ok: false as const, error: "Member not found." };
    const patch = {
      full_name: data.fullName, phone: data.phone, date_of_birth: data.dateOfBirth, gender: data.gender,
      address: data.address, emergency_contact: data.emergencyContact, is_active: data.isActive,
    };
    const { error } = await context.supabase.from("profiles").update(patch).eq("id", data.id);
    if (error) { console.error(error); return { ok: false as const, error: "Could not save changes." }; }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (before.is_active !== data.isActive) {
      // Deactivated accounts are blocked from signing in.
      const { error: banErr } = await supabaseAdmin.auth.admin.updateUserById(data.id, { ban_duration: data.isActive ? "none" : "876000h" });
      if (banErr) console.error(banErr);
    }
    await supabaseAdmin.from("audit_logs").insert({
      actor_id: context.userId, action: "profile.update", entity: "profile", entity_id: data.id, before, after: patch,
    });
    return { ok: true as const };
  });
