import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

// Migration destinations may include this atomic RPC before Cloud's generated
// types do. Keep the extension local; a missing RPC still fails closed.
type SetupDatabase = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Functions"> & {
    Functions: Database["public"]["Functions"] & {
      claim_first_admin: { Args: { _user_id: string }; Returns: undefined };
    };
  };
};

export async function claimFirstAdmin(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const setupClient = supabaseAdmin as SupabaseClient<SetupDatabase>;
  return setupClient.rpc("claim_first_admin", { _user_id: userId });
}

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
