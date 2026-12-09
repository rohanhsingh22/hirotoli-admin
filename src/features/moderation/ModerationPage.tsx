import { useState } from "react";
import { Link } from "react-router-dom";
import { useClaimCaseMutation, useListCasesQuery } from "@/api/adminApi";
import { normalizeApiError } from "@/api/baseApi";
import { useAdminAuth } from "@/auth/AdminAuthContext";
import { PageHeader } from "@/components/data/PageHeader";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/data/StatusBadge";
import { ErrorState, LoadingState } from "@/components/data/States";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { config } from "@/lib/config";

const STATE_OPTIONS = ["", "open", "reviewing", "resolved", "rejected"];
const TYPE_OPTIONS = ["", "user", "channel_message", "direct_message", "thought"];

export function ModerationPage() {
  const { can } = useAdminAuth();
  const canAssign = can("reports.assign");
  const [state, setState] = useState("");
  const [type, setType] = useState("");
  const [assignee, setAssignee] = useState("");
  const [limit, setLimit] = useState("20");
  const [applied, setApplied] = useState({ state: "", type: "", assignee: "", limit: "20" });
  const [cursorStack, setCursorStack] = useState<Array<string | undefined>>([undefined]);
  const cursor = cursorStack[cursorStack.length - 1];
  const [actionError, setActionError] = useState<string | null>(null);

  const { data, error, isLoading, isFetching, refetch } = useListCasesQuery({
    state: applied.state || undefined,
    type: applied.type || undefined,
    assignee: applied.assignee || undefined,
    limit: applied.limit,
    cursor,
  });
  const [claim, { isLoading: claiming }] = useClaimCaseMutation();

  const applyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    setApplied({ state, type, assignee: assignee.trim(), limit });
    setCursorStack([undefined]);
  };

  const resetFilters = () => {
    setState("");
    setType("");
    setAssignee("");
    setLimit("20");
    setApplied({ state: "", type: "", assignee: "", limit: "20" });
    setCursorStack([undefined]);
  };

  const handleClaim = async (caseId: string) => {
    setActionError(null);
    try {
      await claim(caseId).unwrap();
      refetch();
    } catch (err) {
      const { code, message } = normalizeApiError(err);
      setActionError(
        code === "CASE_ALREADY_CLAIMED"
          ? "Already claimed by another moderator — reloaded. Ask them before overriding."
          : code === "CASE_ALREADY_RESOLVED"
            ? "Already resolved — no further action needed."
            : message,
      );
      refetch();
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Safety"
        title="Moderation queue"
        subtitle="Unified Report + ThoughtReport inbox. Claim is concurrency-safe (409 on double-claim); resolve needs a reason and is audited. Removal is separate from resolving."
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
        <label className="block space-y-1 text-sm">
          <span className="font-medium">State</span>
          <select
            className="h-11 rounded-xl border border-input bg-surface px-2 text-sm"
            value={state}
            onChange={(e) => setState(e.target.value)}
          >
            {STATE_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s === "" ? "any state" : s}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1 text-sm">
          <span className="font-medium">Type</span>
          <select
            className="h-11 rounded-xl border border-input bg-surface px-2 text-sm"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            {TYPE_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {t === "" ? "any type" : t}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1 text-sm">
          <span className="font-medium">Assignee (UUID)</span>
          <Input
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
            placeholder="reviewer user id"
          />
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

      {actionError ? (
        <p role="alert" className="rounded-xl border border-line bg-surface p-3 text-sm">
          {actionError}
        </p>
      ) : null}
      {isLoading ? <LoadingState label="Loading moderation cases" /> : null}
      {error ? (
        <ErrorState
          title="Moderation queue failed to load"
          detail={normalizeApiError(error).message}
          onRetry={() => refetch()}
        />
      ) : null}
      {data ? (
        <>
          <DataTable
            rows={data.items}
            emptyHint="Queue is clear. No cases match the current filters."
            columns={[
              {
                key: "id",
                header: "Case",
                render: (r) => (
                  <Link
                    to={`/moderation/${encodeURIComponent(r.id)}`}
                    className="font-mono text-xs text-brand-ink hover:underline"
                  >
                    {r.id}
                  </Link>
                ),
              },
              { key: "source", header: "Source", render: (r) => `${r.sourceType}` },
              { key: "reason", header: "Reason", render: (r) => r.reason },
              { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
              { key: "priority", header: "Priority", render: (r) => <StatusBadge status={r.priority} /> },
              {
                key: "claim",
                header: "Claim",
                render: (r) =>
                  r.status === "open" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!canAssign || claiming}
                      title={canAssign ? "reports.assign" : "Requires reports.assign"}
                      onClick={() => handleClaim(r.id)}
                    >
                      Claim
                    </Button>
                  ) : (
                    <span className="text-xs text-ink-muted">{r.assigneeId ? "claimed" : "—"}</span>
                  ),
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
              {data.items.length} rows · open → reviewing → resolved/rejected · reporter identity
              protected by role.
            </span>
          </div>
        </>
      ) : null}
    </div>
  );
}
