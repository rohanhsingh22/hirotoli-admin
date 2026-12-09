import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useListUsersQuery } from "@/api/adminApi";
import { normalizeApiError } from "@/api/baseApi";
import { PageHeader } from "@/components/data/PageHeader";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/data/StatusBadge";
import { ErrorState, LoadingState } from "@/components/data/States";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { config } from "@/lib/config";

const STATUS_OPTIONS = ["", "active", "muted", "banned", "deleted"];
const ROLE_OPTIONS = ["", "user", "moderator", "admin", "owner"];

export function UsersPage() {
  const [params] = useSearchParams();
  const search = (params.get("search") ?? "").slice(0, 100);
  return <UsersList key={search} initialSearch={search} />;
}

function UsersList({ initialSearch }: { initialSearch: string }) {
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [status, setStatus] = useState("");
  const [role, setRole] = useState("");
  const [limit, setLimit] = useState("20");
  const [applied, setApplied] = useState({ search: initialSearch, status: "", role: "", limit: "20" });
  const [cursorStack, setCursorStack] = useState<Array<string | undefined>>([undefined]);
  const cursor = cursorStack[cursorStack.length - 1];

  const { data, error, isLoading, isFetching, refetch } = useListUsersQuery({
    search: applied.search || undefined,
    status: applied.status || undefined,
    role: applied.role || undefined,
    limit: applied.limit,
    cursor,
  });

  const applyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    setApplied({
      search: searchInput.trim(),
      status,
      role,
      limit,
    });
    setCursorStack([undefined]);
  };

  const resetFilters = () => {
    setSearchInput("");
    setStatus("");
    setRole("");
    setLimit("20");
    setApplied({ search: "", status: "", role: "", limit: "20" });
    setCursorStack([undefined]);
  };

  const nextPage = () => {
    if (data?.hasMore && data.nextCursor) {
      const next: string = data.nextCursor;
      setCursorStack((prev) => [...prev, next]);
    }
  };

  const prevPage = () => {
    if (cursorStack.length > 1) {
      setCursorStack((prev) => prev.slice(0, -1));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Safety"
        title="Users"
        subtitle="Search display name, username, or public ID (HRT-XXXX). Provider emails are never searchable or exported."
        actions={
          <Badge variant={config.useMockApi ? "warning" : "success"}>
            {config.useMockApi ? "mock data" : "live API"}
          </Badge>
        }
      />

      <form
        onSubmit={applyFilters}
        className="flex flex-wrap items-end gap-2 rounded-2xl border border-line bg-surface p-4"
      >
        <label className="block min-w-[200px] flex-1 space-y-1 text-sm">
          <span className="font-medium">Search</span>
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="name, @username, or HRT-0001"
          />
        </label>
        <label className="block space-y-1 text-sm">
          <span className="font-medium">Status</span>
          <select
            className="h-11 rounded-xl border border-input bg-surface px-2 text-sm"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s === "" ? "any status" : s}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1 text-sm">
          <span className="font-medium">Role</span>
          <select
            className="h-11 rounded-xl border border-input bg-surface px-2 text-sm"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            {ROLE_OPTIONS.map((r) => (
              <option key={r} value={r}>
                {r === "" ? "any role" : r}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1 text-sm">
          <span className="font-medium">Limit</span>
          <select
            className="h-11 rounded-xl border border-input bg-surface px-2 text-sm"
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
          >
            {["10", "20", "50", "100"].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" size="sm" disabled={isFetching}>
          Apply
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={resetFilters}>
          Reset
        </Button>
      </form>

      {isLoading ? <LoadingState label="Loading users" /> : null}
      {error ? (
        <ErrorState
          title="Users failed to load"
          detail={normalizeApiError(error).message}
          onRetry={() => refetch()}
        />
      ) : null}
      {data ? (
        <>
          <DataTable
            rows={data.items}
            emptyHint="No users match the current filters."
            columns={[
              {
                key: "displayName",
                header: "Member",
                render: (r) => (
                  <div>
                    <Link
                      to={`/users/${encodeURIComponent(r.id)}`}
                      className="font-medium text-brand-ink hover:underline"
                    >
                      {r.displayName}
                    </Link>
                    <p className="text-xs text-ink-muted">
                      @{r.username} · {r.publicUserId}
                    </p>
                  </div>
                ),
              },
              { key: "role", header: "Role", render: (r) => r.role },
              { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
              { key: "toli", header: "Toli", render: (r) => r.toli ?? "—" },
              {
                key: "createdAt",
                header: "Joined",
                render: (r) => new Date(r.createdAt).toLocaleDateString(),
              },
            ]}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={cursorStack.length <= 1 || isFetching}
              onClick={prevPage}
            >
              Back
            </Button>
            <Button size="sm" variant="outline" disabled={!data.hasMore || isFetching} onClick={nextPage}>
              {isFetching ? "Loading…" : data.hasMore ? "Next page" : "No more pages"}
            </Button>
            <span className="text-xs text-ink-muted">
              {data.items.length} rows · cursor pagination (createdAt DESC, id DESC), stable across
              inserts.
            </span>
          </div>
        </>
      ) : null}
    </div>
  );
}
