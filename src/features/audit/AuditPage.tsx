import { useState } from "react";
import { useListAuditQuery } from "@/api/adminApi";
import { normalizeApiError } from "@/api/baseApi";
import { useAdminAuth } from "@/auth/AdminAuthContext";
import { PageHeader } from "@/components/data/PageHeader";
import { DataTable } from "@/components/data/DataTable";
import { ErrorState, LoadingState } from "@/components/data/States";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { config } from "@/lib/config";

export function AuditPage() {
  const { session } = useAdminAuth();
  const isModerator = session.role === "moderator";

  const [actorInput, setActorInput] = useState("");
  const [actionInput, setActionInput] = useState("");
  const [fromInput, setFromInput] = useState("");
  const [toInput, setToInput] = useState("");
  const [limit, setLimit] = useState("20");
  const [applied, setApplied] = useState({
    actorId: "",
    action: "",
    from: "",
    to: "",
    limit: "20",
  });
  const [cursorStack, setCursorStack] = useState<Array<string | undefined>>([undefined]);
  const cursor = cursorStack[cursorStack.length - 1];

  const toIso = (d: string, end: boolean) => {
    if (!d) return undefined;
    const parsed = new Date(`${d}T${end ? "23:59:59.999Z" : "00:00:00.000Z"}`);
    return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
  };

  const { data, error, isLoading, isFetching, refetch } = useListAuditQuery({
    actorId: applied.actorId || undefined,
    action: applied.action || undefined,
    from: toIso(applied.from, false),
    to: toIso(applied.to, true),
    limit: applied.limit,
    cursor,
  });

  const applyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    setApplied({
      actorId: actorInput.trim(),
      action: actionInput.trim(),
      from: fromInput,
      to: toInput,
      limit,
    });
    setCursorStack([undefined]);
  };

  const resetFilters = () => {
    setActorInput("");
    setActionInput("");
    setFromInput("");
    setToInput("");
    setLimit("20");
    setApplied({ actorId: "", action: "", from: "", to: "", limit: "20" });
    setCursorStack([undefined]);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Governance"
        title="Audit log"
        subtitle="Read-only consequential-action history. Append-only store; redacted before/after only, no tokens or private bodies."
        actions={
          <Badge variant={config.useMockApi ? "warning" : "success"}>
            {config.useMockApi ? "mock data" : "live API"}
          </Badge>
        }
      />

      {isModerator ? (
        <p className="rounded-xl border border-line bg-surface p-3 text-sm text-ink-muted">
          Moderators see only their own actions (server-enforced actor scoping).
        </p>
      ) : null}

      <form
        onSubmit={applyFilters}
        className="flex flex-wrap items-end gap-2 rounded-2xl border border-line bg-surface p-4"
      >
        <label className="block space-y-1 text-sm">
          <span className="font-medium">Actor ID (UUID)</span>
          <Input
            value={actorInput}
            onChange={(e) => setActorInput(e.target.value)}
            placeholder="owner filter (owners only)"
            disabled={isModerator}
          />
        </label>
        <label className="block space-y-1 text-sm">
          <span className="font-medium">Action contains</span>
          <Input
            value={actionInput}
            onChange={(e) => setActionInput(e.target.value)}
            placeholder="ban_user, mute_user…"
          />
        </label>
        <label className="block space-y-1 text-sm">
          <span className="font-medium">From</span>
          <Input type="date" value={fromInput} onChange={(e) => setFromInput(e.target.value)} />
        </label>
        <label className="block space-y-1 text-sm">
          <span className="font-medium">To</span>
          <Input type="date" value={toInput} onChange={(e) => setToInput(e.target.value)} />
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

      {isLoading ? <LoadingState label="Loading audit events" /> : null}
      {error ? (
        <ErrorState
          title="Audit log failed to load"
          detail={normalizeApiError(error).message}
          onRetry={() => refetch()}
        />
      ) : null}
      {data ? (
        <>
          <DataTable
            rows={data.items}
            emptyHint="No audited actions in range."
            columns={[
              { key: "action", header: "Action", render: (r) => <span className="font-mono text-xs">{r.action}</span> },
              { key: "actor", header: "Actor", render: (r) => `${r.actorRole}` },
              { key: "target", header: "Target", render: (r) => (r.targetId ? `${r.targetType}:${r.targetId.slice(0, 8)}` : "—") },
              { key: "reason", header: "Reason", render: (r) => r.reason ?? "—" },
              {
                key: "createdAt",
                header: "At",
                render: (r) => new Date(r.createdAt).toLocaleString(),
              },
            ]}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={cursorStack.length <= 1 || isFetching}
              onClick={() => setCursorStack((prev) => prev.slice(0, -1))}
            >
              Back
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={!data.hasMore || isFetching}
              onClick={() => {
                if (data.nextCursor) {
                  const next: string = data.nextCursor;
                  setCursorStack((prev) => [...prev, next]);
                }
              }}
            >
              {isFetching ? "Loading…" : data.hasMore ? "Next page" : "No more pages"}
            </Button>
            <span className="text-xs text-ink-muted">
              {data.items.length} rows · cursor pagination (createdAt DESC, id DESC). No
              mutation or export without permission.
            </span>
          </div>
        </>
      ) : null}
    </div>
  );
}
