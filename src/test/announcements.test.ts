import { describe, expect, it } from "vitest";
import { announcementSchema, unreadCount } from "@/lib/announcement-schema";

describe("announcements", () => {
  it("counts only published items not yet read", () => expect(unreadCount(["a", "b", "c"], new Set(["b"]))).toBe(2));
  it("requires a title", () => expect(announcementSchema.safeParse({ id: null, title: "", body: "Gym closed Sunday", publish: true }).success).toBe(false));
});
