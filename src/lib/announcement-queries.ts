import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const adminAnnouncementsQuery = queryOptions({
  queryKey: ["announcements", "admin"],
  queryFn: async () => {
    const { data, error } = await supabase.from("announcements")
      .select("id, title, body, status, published_at, created_at, announcement_reads(count)").order("created_at", { ascending: false });
    if (error) throw error;
    return data.map((a) => ({ ...a, reads: (a.announcement_reads as unknown as { count: number }[])[0]?.count ?? 0 }));
  },
});

export const myAnnouncementsQuery = (userId: string) => queryOptions({
  queryKey: ["announcements", "mine", userId],
  queryFn: async () => {
    const [ann, reads] = await Promise.all([
      supabase.from("announcements").select("id, title, body, published_at").eq("status", "published").order("published_at", { ascending: false }).limit(30),
      supabase.from("announcement_reads").select("announcement_id").eq("member_id", userId),
    ]);
    if (ann.error) throw ann.error;
    if (reads.error) throw reads.error;
    return { items: ann.data, readIds: reads.data.map((r) => r.announcement_id) };
  },
});
