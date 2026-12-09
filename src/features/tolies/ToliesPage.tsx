import { useListTolisQuery } from "@/api/adminApi";
import { normalizeApiError } from "@/api/baseApi";
import { PageHeader } from "@/components/data/PageHeader";
import { ErrorState, LoadingState } from "@/components/data/States";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { config } from "@/lib/config";

export function ToliesPage() {
  const { data, error, isLoading, refetch } = useListTolisQuery();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Communities"
        title="Tolies"
        subtitle="Five fixed communities — Vector, Wave, Quantum, Orbit, Flux. Exactly one Toli per member; rooms are seed-managed."
        actions={
          <Badge variant={config.useMockApi ? "warning" : "success"}>
            {config.useMockApi ? "mock data" : "live API"}
          </Badge>
        }
      />
      {isLoading ? <LoadingState label="Loading tolies" /> : null}
      {error ? (
        <ErrorState title="Tolies failed to load" detail={normalizeApiError(error).message} onRetry={() => refetch()} />
      ) : null}
      {data ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((t) => (
            <Card key={t.id}>
              <CardHeader>
                <h2 className="text-base font-semibold">{t.name}</h2>
                <p className="text-xs text-ink-muted">{t.motto}</p>
              </CardHeader>
              <CardContent className="space-y-1 text-sm">
                <p className="text-ink-muted">{t.description}</p>
                <p>Members: {t.memberCount}</p>
                <p>Active messages: {t.activeMessages}</p>
                <p className="font-mono text-xs text-ink-muted">
                  #{t.channel?.slug ?? "no-room"} · {t.channel?.isActive ? "room active" : "room inactive"}
                </p>
                <p className="text-xs text-ink-muted">
                  Last activity: {t.lastMessageAt ? new Date(t.lastMessageAt).toLocaleString() : "—"}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}
    </div>
  );
}
