import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useGetAnalyticsActivityQuery } from "@/api/adminApi";
import { normalizeApiError } from "@/api/baseApi";
import { PageHeader } from "@/components/data/PageHeader";
import { MetricCard } from "@/components/data/MetricCard";
import { ErrorState, LoadingState } from "@/components/data/States";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { config } from "@/lib/config";

export function AnalyticsPage() {
  const [fromInput, setFromInput] = useState("");
  const [toInput, setToInput] = useState("");
  const [granularity, setGranularity] = useState("day");
  const [range, setRange] = useState<{ from?: string; to?: string; granularity?: string }>({});

  const { data, error, isLoading, isFetching, refetch } = useGetAnalyticsActivityQuery(range);

  const toIso = (d: string, end: boolean) => {
    if (!d) return undefined;
    const parsed = new Date(`${d}T${end ? "23:59:59.999Z" : "00:00:00.000Z"}`);
    return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
  };

  const apply = (e: React.FormEvent) => {
    e.preventDefault();
    setRange({ from: toIso(fromInput, false), to: toIso(toInput, true), granularity });
  };

  const reset = () => {
    setFromInput("");
    setToInput("");
    setGranularity("day");
    setRange({});
  };

  const totals = data
    ? {
        registrations: data.buckets.reduce((t, b) => t + b.registrations, 0),
        messages: data.buckets.reduce((t, b) => t + b.messages, 0),
        thoughts: data.buckets.reduce((t, b) => t + b.thoughts, 0),
        reports: data.buckets.reduce((t, b) => t + b.reportsCreated, 0),
      }
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Workspace"
        title="Analytics"
        subtitle="Explore growth, activity, and moderation trends by UTC day or week."
        actions={
          <Badge variant={config.useMockApi ? "warning" : "success"}>
            {config.useMockApi ? "mock data" : "live API"}
          </Badge>
        }
      />

      <form onSubmit={apply} className="flex flex-wrap items-end gap-2 rounded-2xl border border-line bg-surface p-4">
        <label className="block space-y-1 text-sm">
          <span className="font-medium">From (UTC)</span>
          <Input type="date" value={fromInput} onChange={(e) => setFromInput(e.target.value)} />
        </label>
        <label className="block space-y-1 text-sm">
          <span className="font-medium">To (UTC)</span>
          <Input type="date" value={toInput} onChange={(e) => setToInput(e.target.value)} />
        </label>
        <label className="block space-y-1 text-sm">
          <span className="font-medium">Buckets</span>
          <select className="h-11 rounded-xl border border-input bg-surface px-2 text-sm" value={granularity} onChange={(e) => setGranularity(e.target.value)}>
            <option value="day">day</option>
            <option value="week">week</option>
          </select>
        </label>
        <Button type="submit" size="sm" disabled={isFetching}>Apply</Button>
        <Button type="button" size="sm" variant="outline" onClick={reset}>Reset (30d)</Button>
      </form>

      {isLoading ? <LoadingState label="Loading analytics" /> : null}
      {error ? (
        <ErrorState title="Analytics failed to load" detail={normalizeApiError(error).message} onRetry={() => refetch()} />
      ) : null}

      {data && totals ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="Registrations" value={totals.registrations.toLocaleString()} hint="in range" />
            <MetricCard label="Messages" value={totals.messages.toLocaleString()} hint="channel, in range" />
            <MetricCard label="Thoughts" value={totals.thoughts.toLocaleString()} hint="in range" />
            <MetricCard label="Reports filed" value={totals.reports.toLocaleString()} hint="both sources" />
          </div>

          <Card>
            <CardHeader>
              <h2 className="text-base font-semibold">Growth — registrations per bucket</h2>
            </CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.buckets}>
                  <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="4 4" />
                  <XAxis dataKey="bucket" tick={{ fontSize: 11, fill: "var(--ink-subtle)" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "var(--ink-subtle)" }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="registrations" name="Registrations" fill="#575bda" radius={[5, 5, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-base font-semibold">Activity — messages, thoughts, active users</h2>
            </CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.buckets}>
                  <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="4 4" />
                  <XAxis dataKey="bucket" tick={{ fontSize: 11, fill: "var(--ink-subtle)" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "var(--ink-subtle)" }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="messages" name="Messages" stroke="#575bda" strokeWidth={2.5} dot={false} />
                  <Line type="monotone" dataKey="thoughts" name="Thoughts" stroke="#0e826e" strokeWidth={2.5} dot={false} />
                  <Line type="monotone" dataKey="activeUsers" name="Active users" stroke="#bc5f27" strokeWidth={2.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-base font-semibold">Moderation trend</h2>
            </CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.buckets}>
                  <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="4 4" />
                  <XAxis dataKey="bucket" tick={{ fontSize: 11, fill: "var(--ink-subtle)" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "var(--ink-subtle)" }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="reportsCreated" name="Filed" stroke="#b6552c" strokeWidth={2.5} dot={false} />
                  <Line type="monotone" dataKey="reportsResolved" name="Resolved" stroke="#0e826e" strokeWidth={2.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <p className="text-xs text-ink-muted">
            Range {data.from.slice(0, 10)} → {data.to.slice(0, 10)} · {data.buckets.length} buckets ({data.granularity}) ·{" "}
            {config.useMockApi ? "mocked series" : "live aggregates, reproducible from source tables"}.
          </p>
        </>
      ) : null}
    </div>
  );
}
