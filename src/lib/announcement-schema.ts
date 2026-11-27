import { z } from "zod";

export const announcementSchema = z.object({
  id: z.string().uuid().nullable(),
  title: z.string().trim().min(3, "Title needs at least 3 characters").max(120, "Title is too long"),
  body: z.string().trim().min(5, "Message needs at least 5 characters").max(4000, "Message is too long"),
  publish: z.boolean(),
});

export const announcementStatusSchema = z.object({ id: z.string().uuid(), status: z.enum(["draft", "published", "archived"]) });

/** Unread = published announcements the member hasn't opened. */
export const unreadCount = (publishedIds: string[], readIds: Set<string>) => publishedIds.filter((id) => !readIds.has(id)).length;
