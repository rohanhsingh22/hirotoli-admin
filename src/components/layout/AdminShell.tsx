import { Suspense, useState, type FormEvent } from "react";
import { LoadingState } from "@/components/data/States";
import * as Dialog from "@radix-ui/react-dialog";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Activity, ArrowUpRight, BarChart3, BookOpen, ChevronRight, CircleHelp, FileText,
  Hash, LayoutDashboard, LogOut, Megaphone, Menu, Network, Search, Settings2,
  Shield, ShieldCheck, Users, UsersRound, X, type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { config } from "@/lib/config";
import { useAdminAuth } from "@/auth/AdminAuthContext";
import { NAV_ITEMS } from "@/lib/permissions";
import { Button } from "@/components/ui/button";

const GROUPS = ["Workspace", "Safety", "Communities", "Governance", "Operations"] as const;
const NAV_ICONS: Record<string, LucideIcon> = {
  "/overview": LayoutDashboard, "/analytics": BarChart3, "/moderation": Shield,
  "/users": Users, "/content": FileText, "/dictionary": BookOpen, "/channels": Hash,
  "/tolis": Network, "/announcements": Megaphone, "/audit": FileText,
  "/staff": UsersRound, "/settings": Settings2, "/health": Activity,
};

function Brand({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link to="/overview" className="admin-brand" onClick={onNavigate}>
      <span className="admin-brand-mark"><ShieldCheck size={21} aria-hidden /></span>
      <span><strong>HiRotoli</strong><small>Admin console</small></span>
    </Link>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { can } = useAdminAuth();
  const items = NAV_ITEMS.filter(({ permission }) => !permission || can(permission));

  return (
    <nav aria-label="Admin sections" className="admin-navigation">
      {GROUPS.map((group) => {
        const groupItems = items.filter((item) => item.group === group);
        if (!groupItems.length) return null;
        return (
          <div key={group}>
            <p className="admin-nav-group">{group}</p>
            <ul>
              {groupItems.map((item) => {
                const Icon = NAV_ICONS[item.to] ?? CircleHelp;
                return (
                  <li key={item.to}>
                    <NavLink to={item.to} onClick={onNavigate} className={({ isActive }) => cn(
                      "admin-nav-link",
                      isActive && "admin-nav-link-current",
                    )}>
                      <Icon size={17} aria-hidden />
                      <span>{item.label}</span>
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

function AdminSidebar({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <>
      <Brand onNavigate={onNavigate} />
      <SidebarContent onNavigate={onNavigate} />
      <div className="admin-sidebar-footer">
        <span aria-hidden className={cn("admin-env-dot", config.useMockApi && "admin-env-dot-preview")} />
        <span>{config.useMockApi ? "Preview mode" : config.envLabel}</span>
      </div>
    </>
  );
}

export function AdminShell() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { session, previewAs, logout, can } = useAdminAuth();
  const [userSearch, setUserSearch] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const section = NAV_ITEMS.find((item) => pathname === item.to || pathname.startsWith(item.to + "/"));
  const detail = section && pathname !== section.to;
  const initials = session.displayName.trim().split(/\s+/).slice(0, 2).map((name) => name[0]).join("");

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  const searchUsers = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const search = userSearch.trim();
    if (search) {
      navigate(`/users?${new URLSearchParams({ search })}`);
      setDrawerOpen(false);
    }
  };

  return (
    <div className="admin-shell">
      <a href="#main-content" className="admin-skip-link">Skip to content</a>
      <aside className="admin-sidebar"><AdminSidebar /></aside>
      <div className="admin-workspace">
        <header className="admin-topbar">
          <Dialog.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
            <Dialog.Trigger asChild>
              <Button variant="outline" size="icon" className="lg:hidden" aria-label="Open navigation">
                <Menu size={20} aria-hidden />
              </Button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="admin-drawer-overlay" />
              <Dialog.Content className="admin-drawer">
                <Dialog.Title className="sr-only">Admin navigation</Dialog.Title>
                <Dialog.Description className="sr-only">Select a section of the admin console.</Dialog.Description>
                <Dialog.Close asChild>
                  <button type="button" className="admin-drawer-close" aria-label="Close navigation"><X size={20} aria-hidden /></button>
                </Dialog.Close>
                <AdminSidebar onNavigate={() => setDrawerOpen(false)} />
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
          <nav aria-label="Breadcrumb" className="admin-breadcrumb">
            <span>{section?.group ?? "Workspace"}</span>
            <ChevronRight size={13} aria-hidden />
            {section && detail ? <Link to={section.to}>{section.label}</Link> : <strong aria-current="page">{section?.label ?? "Admin console"}</strong>}
            {detail ? <><ChevronRight size={13} aria-hidden /><strong className="hidden sm:block" aria-current="page">{section?.to === "/users" ? "User details" : "Case details"}</strong></> : null}
          </nav>
          <div className="admin-topbar-actions">
            {can("users.read") ? (
              <form className="admin-top-search" role="search" onSubmit={searchUsers}>
                <Search size={16} aria-hidden />
                <label htmlFor="nav-user-search" className="sr-only">Find a user</label>
                <input id="nav-user-search" type="search" value={userSearch} maxLength={100}
                  onChange={(event) => setUserSearch(event.target.value)} placeholder="Find a user" />
                <button type="submit" disabled={!userSearch.trim()} aria-label="Search users">
                  <ArrowUpRight size={15} aria-hidden />
                </button>
              </form>
            ) : null}
            {config.useMockApi ? (
              <select aria-label="Preview role" className="admin-role-select" value={session.role ?? ""} onChange={(event) => {
                const next = (event.target.value || null) as typeof session.role;
                previewAs(next);
                navigate(next ? "/overview" : "/login");
              }}>
                <option value="">Signed out</option>
                <option value="owner">Owner preview</option>
                <option value="admin">Admin preview</option>
                <option value="moderator">Moderator preview</option>
              </select>
            ) : (
              <>
                <Link to="/settings" className="admin-account" aria-label="Account settings">
                  <span className="admin-account-avatar" aria-hidden>{initials || "H"}</span>
                  <span className="admin-account-identity"><strong>{session.displayName}</strong><small>{session.role}</small></span>
                </Link>
                <Button aria-label="Sign out" title="Sign out" variant="ghost" size="icon" disabled={signingOut} onClick={handleLogout}>
                  <LogOut size={17} aria-hidden />
                </Button>
              </>
            )}
          </div>
        </header>
        <main id="main-content" tabIndex={-1}>
          <div className="page-container"><Suspense fallback={<LoadingState label="Loading page" />}><Outlet /></Suspense></div>
        </main>
      </div>
    </div>
  );
}
