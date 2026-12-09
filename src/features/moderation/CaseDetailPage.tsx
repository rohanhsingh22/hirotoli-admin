import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  useClaimCaseMutation,
  useGetCaseDetailQuery,
  useRemoveContentMutation,
  useResolveCaseMutation,
} from "@/api/adminApi";
import { normalizeApiError } from "@/api/baseApi";
import { useAdminAuth } from "@/auth/AdminAuthContext";
import { PageHeader } from "@/components/data/PageHeader";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/data/StatusBadge";
import { ErrorState, LoadingState } from "@/components/data/States";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { ContentRemoveKind } from "@/types/admin";

export function CaseDetailPage() {
  const { caseId = "" } = useParams();
  const decodedId = decodeURIComponent(caseId);
  const { can } = useAdminAuth();
  const canAssign = can("reports.assign");
  const canResolve = can("reports.resolve");
  const canRemove = can("content.remove");

  const { data, error, isLoading, refetch } = useGetCaseDetailQuery(decodedId, {
    skip: !decodedId,
  });
  const [claim, { isLoading: claiming }] = useClaimCaseMutation();
  const [resolve, { isLoading: resolving }] = useResolveCaseMutation();
  const [remove, { isLoading: removing }] = useRemoveContentMutation();

  const [resolveStatus, setResolveStatus] = useState<"resolved" | "rejected">("resolved");
  const [reason, setReason] = useState("");
  const [removeReason, setRemoveReason] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionOk, setActionOk] = useState<string | null>(null);

  const handleClaim = async () => {
    setActionError(null);
    setActionOk(null);
    try {
      await claim(decodedId).unwrap();
      setActionOk("Claimed — case is now reviewing under your id.");
      refetch();
    } catch (err) {
      const { code, message } = normalizeApiError(err);
      setActionError(
        code === "CASE_ALREADY_CLAIMED"
          ? "Conflict: another moderator claimed it first. Reloaded latest state."
          : code === "CASE_ALREADY_RESOLVED"
            ? "Conflict: already resolved. No further action needed."
            : message,
      );
      refetch();
    }
  };

  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data || !reason.trim()) return;
    setActionError(null);
    setActionOk(null);
    try {
      await resolve({
        id: decodedId,
        status: resolveStatus,
        reason: reason.trim(),
        expectedReviewedAt: data.version.reviewedAt ?? undefined,
      }).unwrap();
      setActionOk(`Case ${resolveStatus}. Removal (if needed) is a separate audited step.`);
      setReason("");
      refetch();
    } catch (err) {
      const { code, message } = normalizeApiError(err);
      setActionError(
        code === "STALE_CASE_VERSION"
          ? "Stale version: the case changed since you loaded it. Reloaded — review before retrying."
          : code === "CASE_ALREADY_RESOLVED"
            ? "Already resolved by someone else. Reloaded."
            : message,
      );
      refetch();
    }
  };

  const handleRemove = async () => {
    if (!data || !removeReason.trim()) return;
    const kind: ContentRemoveKind | null =
      data.sourceType === "thought"
        ? "thought"
        : data.sourceType === "channel_message"
          ? "channel-message"
          : data.sourceType === "direct_message"
            ? "direct-message"
            : null;
    if (!kind) {
      setActionError("User-target cases have no removable message; use Users sanctions instead.");
      return;
    }
    setActionError(null);
    setActionOk(null);
    try {
      await remove({ kind, id: data.sourceId, reason: removeReason.trim() }).unwrap();
      setActionOk("Content soft-deleted, caches invalidated, audit recorded.");
      setRemoveReason("");
      refetch();
    } catch (err) {
      const { code, message } = normalizeApiError(err);
      setActionError(
        code === "DM_ACCESS_DENIED"
          ? "Denied: only a DM referenced by a report can be removed, and only that message."
          : message,
      );
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Safety"
        title={data ? `Case ${data.id}` : "Case detail"}
        subtitle="Evidence, reporter (role-gated), version token, and audited decision panel. AI summary lands in Phase 6."
        actions={
          <Link to="/moderation">
            <Button size="sm" variant="outline">
              Back to queue
            </Button>
          </Link>
        }
      />

      {isLoading ? <LoadingState label="Loading case" /> : null}
      {error ? (
        <ErrorState
          title="Case failed to load"
          detail={normalizeApiError(error).message}
          onRetry={() => refetch()}
        />
      ) : null}
      {actionError ? (
        <p role="alert" className="rounded-xl border border-line bg-surface p-3 text-sm">
          {actionError}
        </p>
      ) : null}
      {actionOk ? (
        <p role="status" className="rounded-xl border border-line bg-surface p-3 text-sm">
          {actionOk}
        </p>
      ) : null}

      {data ? (
        <>
          <div className="flex flex-wrap gap-2">
            <StatusBadge status={data.status} />
            <StatusBadge status={data.priority} />
            <span className="text-sm text-ink-muted">
              {data.sourceType} · {data.reason} · reported{" "}
              {new Date(data.createdAt).toLocaleString()}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <h2 className="text-base font-semibold">Evidence (minimum necessary)</h2>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {data.details ? <p className="text-ink-muted">Report details: {data.details}</p> : null}
                {data.evidence.thought ? (
                  <p className="whitespace-pre-wrap rounded-xl bg-surface-hover p-3">
                    {data.evidence.thought.body}
                  </p>
                ) : null}
                {data.evidence.channelMessage ? (
                  <>
                    <p className="whitespace-pre-wrap rounded-xl bg-surface-hover p-3">
                      {data.evidence.channelMessage.body}
                    </p>
                    <p className="text-xs text-ink-muted">
                      #{data.evidence.channelMessage.channel?.slug ?? "?"} · sender{" "}
                      {data.evidence.channelMessage.senderId.slice(0, 8)} ·{" "}
                      {data.evidence.channelMessage.status}
                    </p>
                  </>
                ) : null}
                {data.evidence.directMessage ? (
                  <>
                    <p className="whitespace-pre-wrap rounded-xl bg-surface-hover p-3">
                      {data.evidence.directMessage.body}
                    </p>
                    <p className="text-xs text-ink-muted">
                      Single reported DM only — no thread history, no other participants.{" "}
                      {data.evidence.directMessage.status}
                    </p>
                  </>
                ) : null}
                {data.sourceType === "user" ? (
                  <p className="text-ink-muted">
                    User-target report — inspect the account via Users, take sanction there. No
                    message to remove here.
                  </p>
                ) : null}
                <p className="text-xs text-ink-muted">
                  Reporter: {data.reporter.displayName ?? data.reporter.id}
                  {data.reporter.username ? ` (@${data.reporter.username})` : " (id only — moderator view)"}{" "}
                  · Assignee: {data.assigneeId ?? "unclaimed"} · Version: {data.version.status}/
                  {data.version.reviewedAt ?? "never"}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <h2 className="text-base font-semibold">Decision panel</h2>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!canAssign || claiming || data.status !== "open"}
                    title={canAssign ? "reports.assign" : "Requires reports.assign"}
                    onClick={handleClaim}
                  >
                    {claiming ? "Claiming…" : "Claim (open → reviewing)"}
                  </Button>
                </div>
                <form onSubmit={handleResolve} className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    <label className="block space-y-1 text-sm">
                      <span className="font-medium">Outcome</span>
                      <select
                        className="h-11 rounded-xl border border-input bg-surface px-2 text-sm"
                        value={resolveStatus}
                        onChange={(e) => setResolveStatus(e.target.value as "resolved" | "rejected")}
                        disabled={!canResolve || resolving}
                      >
                        <option value="resolved">resolved</option>
                        <option value="rejected">rejected</option>
                      </select>
                    </label>
                  </div>
                  <label className="block space-y-1 text-sm">
                    <span className="font-medium">Resolution reason (required, audited)</span>
                    <textarea
                      className="min-h-[80px] w-full rounded-xl border border-input bg-surface p-3 text-sm"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      maxLength={500}
                      placeholder="Policy section + justification"
                      disabled={!canResolve || resolving}
                    />
                  </label>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={!canResolve || resolving || reason.trim().length === 0}
                    title={canResolve ? "reports.resolve" : "Requires reports.resolve"}
                  >
                    {resolving ? "Resolving…" : `Resolve as ${resolveStatus}`}
                  </Button>
                  {!canResolve ? (
                    <p className="text-xs text-ink-muted">Your role cannot resolve cases.</p>
                  ) : null}
                </form>
                <div className="space-y-2 border-t border-line pt-3">
                  <p className="text-sm font-medium">Remove violating content (separate audit)</p>
                  <label className="block space-y-1 text-sm">
                    <span className="font-medium">Removal reason (required)</span>
                    <textarea
                      className="min-h-[64px] w-full rounded-xl border border-input bg-surface p-3 text-sm"
                      value={removeReason}
                      onChange={(e) => setRemoveReason(e.target.value)}
                      maxLength={500}
                      placeholder="Why this message/thought violates policy"
                      disabled={!canRemove || removing}
                    />
                  </label>
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={!canRemove || removing || removeReason.trim().length === 0}
                    title={canRemove ? "content.remove" : "Requires content.remove"}
                    onClick={handleRemove}
                  >
                    {removing ? "Removing…" : "Remove content"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          <div>
            <h2 className="mb-2 text-base font-semibold">Action history</h2>
            <DataTable
              rows={data.history.moderationActions}
              emptyHint="No moderation actions on this target yet."
              columns={[
                { key: "action", header: "Action", render: (r) => <span className="font-mono text-xs">{r.action}</span> },
                { key: "reason", header: "Reason", render: (r) => r.reason ?? "—" },
                { key: "createdAt", header: "At", render: (r) => new Date(r.createdAt).toLocaleString() },
              ]}
            />
          </div>
          <div>
            <h2 className="mb-2 text-base font-semibold">Audit trail (this case)</h2>
            <DataTable
              rows={data.history.auditEvents}
              emptyHint="No audit events for this case yet."
              columns={[
                { key: "action", header: "Action", render: (r) => <span className="font-mono text-xs">{r.action}</span> },
                { key: "actor", header: "Actor", render: (r) => r.actorRole },
                { key: "reason", header: "Reason", render: (r) => r.reason ?? "—" },
                { key: "createdAt", header: "At", render: (r) => new Date(r.createdAt).toLocaleString() },
              ]}
            />
          </div>
        </>
      ) : null}
    </div>
  );
}
