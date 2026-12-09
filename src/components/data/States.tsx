import { AlertTriangle, Inbox, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" aria-label={label} className="space-y-3">
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-2/3" />
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-line bg-surface p-10 text-center">
      <Inbox className="h-6 w-6 text-ink-subtle" aria-hidden />
      <p className="font-semibold">{title}</p>
      {hint ? <p className="max-w-md text-sm text-ink-muted">{hint}</p> : null}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  detail,
  onRetry,
}: {
  title?: string;
  detail?: string;
  onRetry?: () => void;
}) {
  return (
    <div role="alert" className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface p-10 text-center">
      <AlertTriangle className="h-6 w-6 text-warning" aria-hidden />
      <p className="font-semibold">{title}</p>
      {detail ? <p className="max-w-md text-sm text-ink-muted">{detail}</p> : null}
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-2">
          Retry
        </Button>
      ) : null}
    </div>
  );
}

export function PermissionDeniedState({ hint }: { hint?: string }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface p-10 text-center">
      <Lock className="h-6 w-6 text-ink-subtle" aria-hidden />
      <p className="font-semibold">Access denied</p>
      <p className="max-w-md text-sm text-ink-muted">
        {hint ?? "Your role does not include this section. Contact an owner for access."}
      </p>
    </div>
  );
}
