import { describe, expect, it } from "vitest";
import {
  mockAnalyticsBuckets,
  mockBannedWords,
  mockCases,
  mockChannels,
  mockMe,
  mockNotices,
  mockOpsHealth,
  mockOpsQueues,
  mockOverview,
  mockTolis,
  mockUsers,
} from "@/api/mockData";
import {
  filterMockAudit,
  filterMockCases,
  filterMockUsers,
  mockCaseDetail,
  toQueryString,
} from "@/api/adminApi";

describe("Phase 0 mocked admin contract", () => {
  it("exposes labelled mock overview metrics", () => {
    expect(mockOverview.source).toBe("mock");
    expect(mockOverview.totalUsers).toBeGreaterThan(0);
  });

  it("exposes mock users, cases and session", () => {
    expect(mockUsers.length).toBeGreaterThan(0);
    expect(mockCases.length).toBeGreaterThan(0);
    expect(mockMe.role).toBe("owner");
  });
});

describe("Phase 2 admin reads", () => {
  it("builds bounded query strings without empty params", () => {
    expect(toQueryString({ search: "aarav", status: "", limit: "20" })).toBe(
      "?search=aarav&limit=20",
    );
    expect(toQueryString({})).toBe("");
  });

  it("filters mock users by search/status and paginates by cursor", () => {
    const all = filterMockUsers({ limit: "20" });
    expect(all.items.length).toBe(mockUsers.length);
    expect(all.hasMore).toBe(false);

    const searched = filterMockUsers({ search: "meera" });
    expect(searched.items).toHaveLength(1);
    expect(searched.items[0].username).toBe("meera");

    const muted = filterMockUsers({ status: "muted" });
    expect(muted.items.every((u) => u.status === "muted")).toBe(true);

    const first = filterMockUsers({ limit: "2" });
    expect(first.items).toHaveLength(2);
    expect(first.hasMore).toBe(true);
    expect(first.nextCursor).toBeTruthy();
    const second = filterMockUsers({ limit: "2", cursor: first.nextCursor ?? undefined });
    expect(second.items.length).toBeGreaterThan(0);
    expect(second.items[0].createdAt < (first.nextCursor ?? "")).toBe(true);
  });

  it("filters mock audit by action and paginates", () => {
    const all = filterMockAudit({});
    expect(all.items.length).toBeGreaterThan(0);
    const muted = filterMockAudit({ action: "mute" });
    expect(muted.items.every((r) => r.action.includes("mute"))).toBe(true);
    const none = filterMockAudit({ actorId: "00000000-0000-0000-0000-000000000099" });
    expect(none.items).toHaveLength(0);
  });

  it("keeps failedJobs nullable for Phase 5 ops", () => {
    expect("failedJobs" in mockOverview).toBe(true);
  });
});

describe("Phase 3 moderation cases", () => {
  it("filters mock cases by state and type", () => {
    const open = filterMockCases({ state: "open" });
    expect(open.items.every((c) => c.status === "open")).toBe(true);
    const thoughts = filterMockCases({ type: "thought" });
    expect(thoughts.items.every((c) => c.sourceType === "thought")).toBe(true);
    const dms = filterMockCases({ type: "direct_message" });
    expect(dms.items).toHaveLength(1);
    expect(dms.items[0].sourceType).toBe("direct_message");
  });

  it("builds mock case detail with minimal DM evidence", () => {
    const dm = mockCaseDetail("report:dm-201");
    expect(dm?.sourceType).toBe("direct_message");
    expect(dm?.evidence.directMessage?.id).toBe("dm-201");
    expect(dm?.evidence.directMessage?.body.length).toBeGreaterThan(0);
    expect(mockCaseDetail("report:missing")).toBeNull();
  });

  it("paginates mock cases by cursor without duplicates", () => {
    const first = filterMockCases({ limit: "2" });
    expect(first.items).toHaveLength(2);
    expect(first.hasMore).toBe(true);
    const second = filterMockCases({ limit: "2", cursor: first.nextCursor ?? undefined });
    expect(second.items).toHaveLength(1);
    expect(second.hasMore).toBe(false);
  });
});

describe("Phase 4 community and policy", () => {
  it("flags Toli rooms as system-managed", () => {
    const toliRooms = mockChannels.filter((c) => c.systemManaged);
    expect(toliRooms.length).toBeGreaterThan(0);
    expect(toliRooms.every((c) => c.toliId !== null)).toBe(true);
  });

  it("exposes exactly five fixed Tolies", () => {
    expect(mockTolis.map((t) => t.name).sort()).toEqual(
      ["Flux", "Orbit", "Quantum", "Vector", "Wave"].sort(),
    );
  });

  it("keeps dictionary rules honest (word/severity/active only)", () => {
    for (const r of mockBannedWords) {
      expect(Object.keys(r).sort()).toEqual(
        ["createdAt", "id", "isActive", "severity", "word"].sort(),
      );
    }
  });

  it("tracks single-recipient notices with delivery state", () => {
    expect(mockNotices[0].recipientId).toBeTruthy();
    expect("readAt" in mockNotices[0]).toBe(true);
  });
});

describe("Phase 5 analytics and ops", () => {
  it("charts deterministic UTC buckets", () => {
    expect(mockAnalyticsBuckets.length).toBeGreaterThan(0);
    for (const b of mockAnalyticsBuckets) {
      expect(b.bucket).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      for (const k of ["registrations", "messages", "thoughts", "reportsCreated", "reportsResolved", "activeUsers"] as const) {
        expect(typeof b[k]).toBe("number");
      }
    }
  });

  it("reports service health without secrets", () => {
    expect(mockOpsHealth.services.api).toBe("up");
    expect(JSON.stringify(mockOpsHealth)).not.toMatch(/redis:\/\/|postgres|SECRET|KEY/);
    expect(mockOpsQueues.map((q) => q.name).sort()).toEqual(
      ["message-cleanup", "notifications", "session-cleanup", "thought-events"].sort(),
    );
  });
});
