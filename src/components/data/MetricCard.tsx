import type { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function MetricCard({
  label,
  value,
  hint,
  loading,
  icon,
}: {
  label: string;
  value: string | number;
  hint?: string;
  loading?: boolean;
  icon?: ReactNode;
}) {
  return (
    <Card>
      <CardContent>
        <div className="mb-2.5 flex min-h-7 items-center justify-between gap-2">
          <p className="text-sm font-semibold leading-tight text-ink-muted">{label}</p>
          {icon ? <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand-ink" aria-hidden>{icon}</span> : null}
        </div>
        {loading ? (
          <Skeleton className="mt-2 h-8 w-24" />
        ) : (
          <p className="metric-value">{value}</p>
        )}
        {hint ? <p className="mt-2 text-xs text-ink-subtle">{hint}</p> : null}
      </CardContent>
    </Card>
  );
}
