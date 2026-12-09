import { useState } from "react";
import { useGetOverviewQuery } from "@/api/adminApi";
import { normalizeApiError } from "@/api/baseApi";
import { PageHeader } from "@/components/data/PageHeader";
import { MetricCard } from "@/components/data/MetricCard";
import { ErrorState, LoadingState } from "@/components/data/States";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

function toDateInput(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function toIso(dateInput: string, endOfDay: boolean): string | undefined {
  if (!dateInput) return undefined;
  const d = new Date(`${dateInput}T${endOfDay ? "23:59:59.999Z" : "00:00:00.000Z"}`);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toISOString();
}

export function OverviewPage() {
  const [fromInput, setFromInput] = useState("");
  const [toInput, setToInput] = useState("");
  const [range, setRange] = useState<{ from?: string; to?: string }>({});

  const { data, error, isLoading, isFetching, refetch, fulfilledTimeStamp } =
    useGetOverviewQuery(range);

  const applyRange = (e: React.FormEvent) => {
    e.preventDefault();
    setRange({
      from: toIso(fromInput, false),
      to: toIso(toInput, true),
    });
  };

  const resetRange = () => {
    setFromInput("");
    setToInput("");
    setRange({});
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Workspace"
        title="Overview"
        subtitle="Aggregate operational metrics. DAU = unique users with server-recorded activity in a UTC day (thought opens/likes/comments/shares/hides/reports, profile opens, connection requests; impressions excluded). WAU/MAU are rolling 7/30 days."
        actions={
          <Badge variant={data?.source === "mock" ? "warning" : "success"}>
            {data ? `${data.source} data` : "no data"}
          </Badge>
        }
      />

      <Card>
        <CardContent className="pt-5">
          <form onSubmit={applyRange} className="flex flex-wrap items-end gap-2">
            <label className="block space-y-1 text-sm">
              <span className="font-medium">From (UTC)</span>
              <Input
                type="date"
                value={fromInput}
                onChange={(e) => setFromInput(e.target.value)}
                max={toInput || undefined}
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium">To (UTC)</span>
              <Input
                type="date"
                value={toInput}
                onChange={(e) => setToInput(e.target.value)}
                min={fromInput || undefined}
              />
            </label>
            <Button type="submit" size="sm" disabled={isFetching}>
              {isFetching ? "Loading…" : "Apply range"}
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={resetRange}>
              Reset (30d)
            </Button>
          </form>
          <p className="mt-2 text-xs text-ink-muted">
            Omitted range defaults to trailing 30 days. Ranges over 366 days are rejected. UTC
            transport, local display.
          </p>
        </CardContent>
      </Card>

      {isLoading ? <LoadingState label="Loading overview metrics" /> : null}
      {error ? (
        <ErrorState
          title="Overview failed to load"
          detail={normalizeApiError(error).message}
          onRetry={() => refetch()}
        />
      ) : null}

      {data ? (
        <>
          {data.scoped ? (
            <p className="rounded-xl border border-line bg-surface p-3 text-sm text-ink-muted">
              Scoped moderator view: aggregate shape is stable, ops-adjacent values stay
              restricted. Full platform numbers require owner/admin.
            </p>
          ) : null}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="Total users" value={data.totalUsers.toLocaleString()} hint="excluding deleted" />
            <MetricCard label="New users" value={data.newUsers.toLocaleString()} hint="selected range" />
            <MetricCard label="DAU" value={data.dau.toLocaleString()} hint="UTC day, server-recorded activity" />
            <MetricCard label="WAU" value={data.wau.toLocaleString()} hint="rolling 7 days" />
            <MetricCard label="MAU" value={data.mau.toLocaleString()} hint="rolling 30 days" />
            <MetricCard label="Public messages" value={data.publicMessages.toLocaleString()} hint="selected range" />
            <MetricCard label="Thoughts created" value={data.thoughtsCreated.toLocaleString()} hint="selected range" />
            <MetricCard label="Pending reports" value={data.pendingReports} hint="open + reviewing (both sources)" />
            <MetricCard label="Cases resolved" value={data.casesResolved} hint="resolved + rejected in range" />
            <MetricCard label="Active bans / mutes" value={`${data.activeBans} / ${data.activeMutes}`} hint="current status" />
            <MetricCard
              label="Failed jobs"
              value={data.failedJobs === null || data.failedJobs === undefined ? "—" : data.failedJobs}
              hint="worker queues (Phase 5 ops)"
            />
          </div>
          <Card>
            <CardHeader>
              <h2 className="text-base font-semibold">Data freshness</h2>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-ink-muted">
                Last updated{" "}
                {fulfilledTimeStamp ? new Date(fulfilledTimeStamp).toLocaleString() : "unknown"} · range{" "}
                {data.from ? toDateInput(data.from) : "—"} → {data.to ? toDateInput(data.to) : "—"} ·{" "}
                {data.source === "mock"
                  ? "Mocked contract — no production numbers are shown in mock mode."
                  : "Live API. Counts reconcile to source tables."}
              </p>
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
