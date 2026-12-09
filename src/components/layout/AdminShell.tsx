import { useState, type ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Menu, Search, ShieldCheck, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { config } from "@/lib/config";
import { useAdminAuth } from "@/auth/AdminAuthContext";
import { NAV_ITEMS } from "@/lib/permissions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const GROUPS = ["Workspace", "Safety", "Communities", "Governance", "Operations"] as const;

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { can } = useAdminAuth();
  const items = NAV_ITEMS.filter(({ permission }) => !permission || can(permission));
  return (
    <nav aria-label="Admin sections" className="flex flex-col gap-6 p-4">
      {GROUPS.map((group) => {
        const groupItems = items.filter((i) => i.group === group);
        if (groupItems.length === 0) return null;
        return (
          <div key={group}>
            <p className="px-2 text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
              {group}
            </p>
            <ul className="mt-1 space-y-1">
              {groupItems.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        "block rounded-xl px-3 py-2 text-sm font-medium text-ink-muted hover:bg-surface-hover hover:text-ink",
                        isActive && "bg-brand-soft font-semibold text-brand-ink",
                      )
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { session, previewAs, logout, can } = useAdminAuth();
  const [userSearch, setUserSearch] = useState("");
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-background text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[88rem] items-center gap-3 px-4">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label={drawerOpen ? "Close navigation" : "Open navigation"}
            onClick={() => setDrawerOpen((v) => !v)}
          >
            {drawerOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
          <Link to="/overview" className="flex items-center gap-2 font-bold">
            <ShieldCheck className="h-5 w-5 text-brand" aria-hidden />
            <span>HiRotoli Admin</span>
          </Link>
          <Badge variant="outline" title="Deployment environment">
            {config.envLabel}
          </Badge>
          {config.useMockApi ? <Badge variant="warning">mock api</Badge> : null}
          <div className="ml-auto flex items-center gap-2">
            {can("users.read") ? (
              <form className="hidden items-center gap-2 md:flex" role="search" onSubmit={(event) => {
                event.preventDefault();
                const search = userSearch.trim();
                if (search) navigate(`/users?${new URLSearchParams({ search })}`);
              }}>
                <label className="sr-only" htmlFor="nav-user-search">Find a user</label>
                <input
                  id="nav-user-search"
                  type="search"
                  value={userSearch}
                  onChange={(event) => setUserSearch(event.target.value)}
                  placeholder="Find a user"
                  maxLength={100}
                  className="h-9 w-44 rounded-xl border border-input bg-surface px-3 text-sm"
                />
                <Button type="submit" variant="ghost" size="icon" aria-label="Search users" disabled={!userSearch.trim()}>
                  <Search className="h-4 w-4" aria-hidden />
                </Button>
              </form>
            ) : null}
            <span className="hidden text-sm text-ink-muted sm:inline">
              {session.role ? `${session.displayName} · ${session.role}` : "Signed out"}
            </span>
            {config.useMockApi ? (
              <select
                aria-label="Preview role (mock mode only)"
                className="h-9 rounded-xl border border-input bg-surface px-2 text-sm"
                value={session.role ?? ""}
                onChange={(e) => {
                  const next = e.target.value === "" ? null : e.target.value;
                  previewAs(next as typeof session.role);
                  if (!next) navigate("/login");
                }}
              >
                <option value="">Signed out</option>
                <option value="owner">owner</option>
                <option value="admin">admin</option>
                <option value="moderator">moderator</option>
              </select>
            ) : session.role ? (
              <Button
                size="sm"
                variant="outline"
                onClick={handleLogout}
                aria-label="Sign out of admin console"
              >
                Sign out
              </Button>
            ) : null}
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[88rem]">
        <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 overflow-y-auto border-r border-line lg:block">
          <SidebarContent />
        </aside>
        {drawerOpen ? (
          <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
            <div className="absolute inset-0 bg-overlay" onClick={() => setDrawerOpen(false)} />
            <div className="absolute left-0 top-16 h-[calc(100vh-4rem)] w-72 overflow-y-auto border-r border-line bg-surface">
              <SidebarContent onNavigate={() => setDrawerOpen(false)} />
            </div>
          </div>
        ) : null}
        <main id="main-content" className="min-w-0 flex-1">
          <div className="page-container">{children}</div>
        </main>
      </div>
    </div>
  );
}
