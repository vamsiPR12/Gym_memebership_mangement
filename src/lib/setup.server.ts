export async function adminExists(): Promise<boolean> {
  const { supabaseAdmin } = await import(
    "@/integrations/supabase/client.server"
  );

  const { count, error } = await supabaseAdmin
    .from("user_roles")
    .select("id", { count: "exact", head: true })
    .eq("role", "admin");

  if (error) {
  console.error("[Setup] Full Supabase error:", error);
  console.error("[Setup] Error as JSON:", JSON.stringify(error));
  console.error("[Setup] Error string:", String(error));

  throw new Error("Could not check setup state. Check server terminal.");
}
  return (count ?? 0) > 0;
}


/*export async function adminExists(): Promise<boolean> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { count, error } = await supabaseAdmin.from("user_roles").select("id", { count: "exact", head: true }).eq("role", "admin");
  if (error) throw new Error("Could not check setup state");
  return (count ?? 0) > 0;
}*/
