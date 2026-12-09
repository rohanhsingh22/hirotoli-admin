// Phase 0 permission model. Mirrors Master Plan §4 policy matrix.
// Backend is the authority; this file only drives nav visibility and
// client-side gating. Every API route must still be checked server-side.

export type AdminRole = "owner" | "admin" | "moderator";

export type AdminPermission =
  | "overview.read"
  | "users.read"
  | "users.mute"
  | "users.ban"
  | "reports.read"
  | "reports.assign"
  | "reports.resolve"
  | "content.remove"
  | "channels.read"
  | "channels.write"
  | "toli.system.read"
  | "toli.system.write"
  | "dictionary.write"
  | "notices.publish"
  | "audit.read"
  | "ops.read"
  | "ops.retry"
  | "staff.manage"
  | "ai.use"
  | "ai.configure"
  | "analytics.read"
  | "economy.read"
  | "economy.grant"
  | "home.support";

const ROLE_PERMISSIONS: Record<AdminRole, AdminPermission[]> = {
  owner: [
    "overview.read",
    "users.read",
    "users.mute",
    "users.ban",
    "reports.read",
    "reports.assign",
    "reports.resolve",
    "content.remove",
    "channels.read",
    "channels.write",
    "toli.system.read",
    "toli.system.write",
    "dictionary.write",
    "notices.publish",
    "audit.read",
    "ops.read",
    "staff.manage",
    "ops.retry",
    "ai.use",
    "ai.configure",
    "economy.grant",
    "home.support",
    "analytics.read",
    "economy.read",
  ],
  admin: [
    "overview.read",
    "users.read",
    "users.mute",
    "users.ban",
    "reports.read",
    "reports.assign",
    "reports.resolve",
    "content.remove",
    "channels.read",
    "channels.write",
    "toli.system.read",
    "notices.publish",
    "audit.read",
    "dictionary.write",
    "ai.use",
    "analytics.read",
    "economy.read",
    "ops.read",
  ],
  moderator: [
    "overview.read",
    "users.read",
    "users.mute",
    "reports.read",
    "reports.assign",
    "reports.resolve",
    "content.remove",
    "ai.use",
  ],
};

export function permissionsForRole(role: AdminRole): AdminPermission[] {
  return ROLE_PERMISSIONS[role] ?? [];
}

export function hasPermission(
  role: AdminRole | null | undefined,
  permission: AdminPermission,
): boolean {
  if (!role) return false;
  return permissionsForRole(role).includes(permission);
}

export interface NavItem {
  to: string;
  label: string;
  group: "Workspace" | "Safety" | "Communities" | "Governance" | "Operations";
  permission: AdminPermission | null;
}

export const NAV_ITEMS: NavItem[] = [
  { to: "/overview", label: "Overview", group: "Workspace", permission: "overview.read" },
  { to: "/analytics", label: "Analytics", group: "Workspace", permission: "analytics.read" },
  { to: "/moderation", label: "Moderation Queue", group: "Safety", permission: "reports.read" },
  { to: "/users", label: "Users", group: "Safety", permission: "users.read" },
  { to: "/content", label: "Content", group: "Safety", permission: "reports.read" },
  { to: "/dictionary", label: "Banned Words", group: "Safety", permission: "dictionary.write" },
  { to: "/channels", label: "Public Channels", group: "Communities", permission: "channels.read" },
  { to: "/tolis", label: "Tolies", group: "Communities", permission: "toli.system.read" },
  { to: "/announcements", label: "Announcements", group: "Communities", permission: "notices.publish" },
  { to: "/audit", label: "Audit Log", group: "Governance", permission: "audit.read" },
  { to: "/staff", label: "Staff & Permissions", group: "Governance", permission: "staff.manage" },
  { to: "/settings", label: "Settings", group: "Governance", permission: null },
  { to: "/health", label: "System Health", group: "Operations", permission: "ops.read" },
];

export function visibleNavItems(role: AdminRole | null): NavItem[] {
  if (!role) return [];
  return NAV_ITEMS.filter(
    (item) => item.permission === null || hasPermission(role, item.permission),
  );
}
