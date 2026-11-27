import { supabase } from "@/integrations/supabase/client";

export type AppRole = "admin" | "trainer" | "member";

export async function getMyRoles(userId: string): Promise<AppRole[]> {
  const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  if (error) throw error;
  return data.map((r) => r.role);
}

export const homeFor = (roles: AppRole[]) =>
  roles.includes("admin") || roles.includes("trainer") ? "/admin" : "/portal";
