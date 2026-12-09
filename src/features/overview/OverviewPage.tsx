import { useState } from "react";
import { Activity, ArrowUpRight, CalendarDays, Clock3, MessageSquare, ShieldAlert, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { useGetOverviewQuery, useListCasesQuery } from "@/api/adminApi";
import { normalizeApiError } from "@/api/baseApi";
import { useAdminAuth } from "@/auth/AdminAuthContext";
import { PageHeader } from "@/components/data/PageHeader";
import { MetricCard } from "@/components/data/MetricCard";
import { EmptyState, ErrorState, LoadingState } from "@/components/data/States";
import { StatusBadge } from "@/components/data/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

function toIso(day: string, endOfDay = false) {
  if (!day) return undefined;
  const date = new Date(`${day}T${endOfDay ? "23:59:59.999Z" : "00:00:00.000Z"}`);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

export function OverviewPage() {
  const { can } = useAdminAuth();
  const canReadCases = can("reports.read");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [range, setRange] = useState<{ from?: string; to?: string }>({});
  const { data, error, isLoading, isFetching, refetch, fulfilledTimeStamp } = useGetOverviewQuery(range);
  const cases = useListCasesQuery({ state: "open", limit: "5" }, { skip: !canReadCases });

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Workspace" title="Overview" subtitle="Track community activity, moderation volume, and the latest open reports."
        actions={<Badge variant={data?.source === "mock" ? "warning" : data ? "success" : "outline"}>{data?.source === "mock" ? "Preview data" : data ? "Live data" : "Awaiting data"}</Badge>}
      />
      <Card>
        <CardContent className="flex flex-wrap items-end justify-between gap-3">
          <form className="overview-range flex flex-wrap items-end gap-2" onSubmit={(event) => {
            event.preventDefault();
            setRange({ from: toIso(from), to: toIso(to, true) });
          }}>
            <CalendarDays className="mb-3 mr-1 hidden text-brand md:block" size={19} aria-hidden />
            <label className="block space-y-1 text-xs font-semibold">From (UTC)
              <Input type="date" aria-label="From date in UTC" value={from} max={to || undefined} onChange={(event) => setFrom(event.target.value)} />
            </label>
            <label className="block space-y-1 text-xs font-semibold">To (UTC)
              <Input type="date" aria-label="To date in UTC" value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)} />
            </label>
            <Button type="submit" disabled={isFetching}>{isFetching ? "Updating…" : "Apply range"}</Button>
            <Button type="button" variant="ghost" disabled={!from && !to && !range.from && !range.to} onClick={() => {
              setFrom(""); setTo(""); setRange({});
            }}>Reset</Button>
          </form>
          {data ? (
            <div className="flex items-center gap-2 text-xs text-ink-muted">
              <Clock3 size={15} aria-hidden />
              <div>
                <p className="font-medium text-ink">{data.from?.slice(0, 10)} – {data.to?.slice(0, 10)} UTC</p>
                {fulfilledTimeStamp ? <p>Updated {new Date(fulfilledTimeStamp).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</p> : null}
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {isLoading ? <LoadingState label="Loading overview metrics" /> : null}
      {error ? <ErrorState title="Overview failed to load" detail={normalizeApiError(error).message} onRetry={refetch} /> : null}
      {data ? (
        <>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <MetricCard label="Total users" value={data.totalUsers.toLocaleString()} hint="Excludes deleted accounts" icon={<Users size={17} />} />
            <MetricCard label="Daily active users" value={data.dau.toLocaleString()} hint="Unique active users today" icon={<Activity size={17} />} />
            <MetricCard label="Public messages" value={data.publicMessages.toLocaleString()} hint="Selected range" icon={<MessageSquare size={17} />} />
            <MetricCard label="Pending reports" value={data.pendingReports.toLocaleString()} hint="Open or under review" icon={<ShieldAlert size={17} />} />
          </div>

          <div className="grid items-start gap-4 xl:grid-cols-[1.25fr_1fr]">
            {canReadCases ? (
              <Card>
                <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-semibold">Latest open reports</h2>
                  <Button asChild variant="ghost" size="sm"><Link to="/moderation">Moderation queue <ArrowUpRight size={14} aria-hidden /></Link></Button>
                </CardHeader>
                <CardContent>
                  {cases.isLoading ? <LoadingState label="Loading reports" /> : null}
                  {cases.error ? <ErrorState title="Reports failed to load" detail={normalizeApiError(cases.error).message} onRetry={cases.refetch} /> : null}
                  {cases.data?.items.length ? (
                    <ul className="divide-y divide-line">
                      {cases.data.items.map((item) => (
                        <li key={item.id}>
                          <Link className="flex items-center gap-2 rounded-lg p-2.5 hover:bg-surface-muted" to={`/moderation/${encodeURIComponent(item.id)}`}>
                            <span className="min-w-0 flex-1">
                              <span className="block break-words text-sm font-semibold capitalize">{item.reason.replaceAll("_", " ")}</span>
                              <span className="text-xs capitalize text-ink-muted">{item.sourceType.replaceAll("_", " ")} · {new Date(item.createdAt).toLocaleDateString()}</span>
                            </span>
                            <StatusBadge status={item.priority} />
                            <ArrowUpRight className="shrink-0 text-ink-subtle" size={15} aria-hidden />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : cases.data && !cases.error ? <EmptyState title="No open reports" /> : null}
                </CardContent>
              </Card>
            ) : null}

            <Card>
              <CardHeader><h2 className="text-base font-semibold">Activity and enforcement</h2></CardHeader>
              <CardContent>
                <dl className="divide-y divide-line text-sm">
                  {[
                    ["New users", data.newUsers], ["Active users · 7 days", data.wau],
                    ["Active users · 30 days", data.mau], ["New Thoughts", data.thoughtsCreated],
                    ["Cases closed", data.casesResolved], ["Active bans", data.activeBans],
                    ["Active mutes", data.activeMutes],
                    ...(can("ops.read") ? [["Failed jobs", data.failedJobs ?? "Unavailable"]] : []),
                  ].map(([label, value]) => (
                    <div key={label} className="flex items-center justify-between gap-3 py-2">
                      <dt className="text-ink-muted">{label}</dt><dd className="font-semibold tabular-nums">{value.toLocaleString()}</dd>
                    </div>
                  ))}
                </dl>
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
}
