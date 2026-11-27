import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { announcementSchema, announcementStatusSchema } from "./announcement-schema";
import { assertAdmin } from "./members.server";
import { audit } from "./billing.server";

export const saveAnnouncement = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => announcementSchema.parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const db = context.supabase;
    const row = { title: data.title, body: data.body, ...(data.publish ? { status: "published" as const, published_at: new Date().toISOString() } : {}) };
    const res = data.id
      ? await db.from("announcements").update(row).eq("id", data.id).select("id").single()
      : await db.from("announcements").insert({ ...row, created_by: context.userId }).select("id").single();
    if (res.error) { console.error(res.error); return { ok: false as const, error: "Could not save the announcement." }; }
    await audit(context.userId, data.id ? "announcement.update" : "announcement.create", "announcement", res.data.id, { title: data.title, published: data.publish });
    return { ok: true as const };
  });

export const setAnnouncementStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => announcementStatusSchema.parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const patch = data.status === "published" ? { status: data.status, published_at: new Date().toISOString() } : { status: data.status };
    const { error } = await context.supabase.from("announcements").update(patch).eq("id", data.id);
    if (error) { console.error(error); return { ok: false as const, error: "Could not update the announcement." }; }
    await audit(context.userId, `announcement.${data.status}`, "announcement", data.id, patch);
    return { ok: true as const };
  });
