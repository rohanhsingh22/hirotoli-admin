import { useState } from "react";
import { useGetFailedJobsQuery, useGetOpsHealthQuery, useGetOpsQueuesQuery } from "@/api/adminApi";
import { normalizeApiError } from "@/api/baseApi";
import { PageHeader } from "@/components/data/PageHeader";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/data/StatusBadge";
import { ErrorState, LoadingState } from "@/components/data/States";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { config } from "@/lib/config";
import { useAdminAuth } from "@/auth/AdminAuthContext";
import { useRetryCleanupJobMutation } from "@/api/accountSupportApi";
import { ActionDialog } from "@/components/data/ActionDialog";
import { Input } from "@/components/ui/input";
import type { FailedJob, OpsServiceStatus } from "@/types/admin";

function serviceBadge(status: OpsServiceStatus) {
  return <StatusBadge status={status === "up" ? "active" : status === "down" ? "banned" : "reviewing"} />;
}

function ageLabel(ms: number | null): string {
  if (ms === null || ms === undefined) return "—";
  if (ms < 60_000) return `${Math.round(ms / 1000)}s`;
  if (ms < 3_600_000) return `${Math.round(ms / 60_000)}m`;
  return `${Math.round(ms / 3_600_000)}h`;
}

export function HealthPage() {
  const health = useGetOpsHealthQuery();
  const queues = useGetOpsQueuesQuery();
  const [cursor, setCursor] = useState<string | undefined>(undefined);
  const failed = useGetFailedJobsQuery({ limit: "20", cursor });
  const { can } = useAdminAuth();
  const canRetry = !config.useMockApi && can("ops.retry");
  const [retry, { isLoading: retrying, error: retryError, reset }] = useRetryCleanupJobMutation();
  const [target, setTarget] = useState<FailedJob | null>(null);
  const [reason, setReason] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const confirmRetry = async () => {
    if (!target || !reason.trim() || retrying) return;
    try {
      await retry({ queue: target.queue, jobId: target.id, reason: reason.trim() }).unwrap();
      setTarget(null);
      setNotice("Cleanup retry queued.");
    } catch {
      // The action dialog displays the mutation error.
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operations"
        title="System health"
        subtitle="Fail-soft telemetry: outages render as down/unknown, never a page crash. Payloads, URLs and secrets are never exposed."
        actions={
          <>
            <Badge variant={health.data?.status === "ok" ? "success" : "warning"}>
              {health.data ? health.data.status : "no data"}
            </Badge>
            <Badge variant={config.useMockApi ? "warning" : "success"}>
              {config.useMockApi ? "mock data" : "live API"}
            </Badge>
          </>
        }
      />

      {health.isLoading ? <LoadingState label="Loading health" /> : null}
      {health.error ? (
        <ErrorState title="Health failed to load" detail={normalizeApiError(health.error).message} onRetry={() => health.refetch()} />
      ) : null}
      {health.data ? (
        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold">Services</h2>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-5">
              {(['api', 'database', 'redis', 'realtime', 'worker'] as const).map((s) => (
                <p key={s} className="flex items-center gap-2">
                  <span className="capitalize text-ink-muted">{s}:</span>{" "}
                  {serviceBadge(health.data?.services[s] ?? "unknown")}
                </p>
              ))}
            </div>
            <p className="mt-2 text-xs text-ink-muted">
              Checked {new Date(health.data.timestamp).toLocaleString()} · worker = BullMQ workers observed on queues ·{" "}
              realtime = Socket.IO port probe · failed jobs across queues:{" "}
              {health.data.queuesFailedJobs ?? "—"}
            </p>
          </CardContent>
        </Card>
      ) : null}

      {queues.isLoading ? <LoadingState label="Loading queues" /> : null}
      {queues.error ? (
        <ErrorState title="Queues failed to load" detail={normalizeApiError(queues.error).message} onRetry={() => queues.refetch()} />
      ) : null}
      {queues.data ? (
        <DataTable
          rows={queues.data.map((q) => ({ ...q, id: q.name }))}
          emptyHint="No queues registered."
          columns={[
            { key: "name", header: "Queue", render: (r) => <span className="font-mono text-xs">{r.name}</span> },
            { key: "waiting", header: "Waiting", render: (r) => String(r.counts.waiting) },
            { key: "active", header: "Active", render: (r) => String(r.counts.active) },
            { key: "failed", header: "Failed", render: (r) => String(r.counts.failed) },
            { key: "workers", header: "Workers", render: (r) => String(r.workers) },
            { key: "oldest", header: "Oldest wait", render: (r) => ageLabel(r.oldestWaitingAgeMs) },
          ]}
        />
      ) : null}

      <div>
        <h2 className="mb-2 text-base font-semibold">Failed jobs (redacted — no payloads)</h2>
        {notice ? <p role="status" className="mb-2 text-sm">{notice}</p> : null}
        {failed.isLoading ? <LoadingState label="Loading failed jobs" /> : null}
        {failed.error ? (
          <ErrorState title="Failed jobs unavailable" detail={normalizeApiError(failed.error).message} onRetry={() => failed.refetch()} />
        ) : null}
        {failed.data ? (
          <>
            <DataTable
              rows={failed.data.items.map((job) => ({ ...job, jobId: job.id, id: `${job.queue}:${job.id}` }))}
              emptyHint="No failed jobs. Queues are draining."
              columns={[
                { key: "queue", header: "Queue", render: (r) => <span className="font-mono text-xs">{r.queue}</span> },
                { key: "name", header: "Job", render: (r) => <span className="font-mono text-xs">{r.name}</span> },
                { key: "reason", header: "Reason", render: (r) => <span className="line-clamp-2">{r.failedReason ?? "—"}</span> },
                { key: "attempts", header: "Tries", render: (r) => String(r.attemptsMade) },
                { key: "at", header: "Failed at", render: (r) => new Date(r.failedAt).toLocaleString() },
                ...(canRetry ? [{
                  key: "actions", header: "Actions", render: (job: FailedJob & { jobId: string }) => job.retryable ? (
                    <Button size="sm" variant="outline" onClick={() => {
                      reset(); setNotice(null); setReason(""); setTarget({ ...job, id: job.jobId });
                    }}>Retry cleanup</Button>
                  ) : null,
                }] : []),
              ]}
            />
            <div className="mt-2 flex gap-2">
              <Button size="sm" variant="outline" disabled={!failed.data.hasMore} onClick={() => failed.data?.nextCursor && setCursor(failed.data.nextCursor)}>
                Next page
              </Button>
              {cursor ? <Button size="sm" variant="outline" onClick={() => setCursor(undefined)}>Reset</Button> : null}
            </div>
            <p className="mt-1 text-xs text-ink-muted">Owners can retry failed session cleanup and Home offer expiration jobs.</p>
          </>
        ) : null}
      </div>
      {target ? (
        <ActionDialog title="Retry failed cleanup" description={`${target.name} on ${target.queue}`} confirmLabel="Retry cleanup"
          pending={retrying} disabled={!reason.trim()} error={retryError ? normalizeApiError(retryError).message : null}
          onCancel={() => setTarget(null)} onConfirm={confirmRetry}>
          <label className="block space-y-1 text-sm">Audit reason
            <Input maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} disabled={retrying} />
          </label>
        </ActionDialog>
      ) : null}
    </div>
  );
}
