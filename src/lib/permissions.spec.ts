import { describe, expect, it } from "vitest";
import { hasPermission, visibleNavItems } from "@/lib/permissions";

describe("admin permission matrix (Master Plan §4)", () => {
  it("moderators cannot ban or manage staff", () => {
    expect(hasPermission("moderator", "users.ban")).toBe(false);
    expect(hasPermission("moderator", "staff.manage")).toBe(false);
    expect(hasPermission("moderator", "reports.read")).toBe(true);
  });

  it("admins cannot manage staff; owners can", () => {
    expect(hasPermission("admin", "staff.manage")).toBe(false);
    expect(hasPermission("owner", "staff.manage")).toBe(true);
    expect(hasPermission("owner", "toli.system.write")).toBe(true);
    expect(hasPermission("admin", "toli.system.write")).toBe(false);
  });

  it("hides unauthorized nav entries", () => {
    const moderatorNav = visibleNavItems("moderator").map((i) => i.to);
    expect(moderatorNav).toContain("/moderation");
    expect(moderatorNav).not.toContain("/staff");
    expect(moderatorNav).not.toContain("/health");
    expect(visibleNavItems(null)).toEqual([]);
  });
});
