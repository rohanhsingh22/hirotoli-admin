import { AlertCircle, Inbox, LoaderCircle, LockKeyhole, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function State({
  icon: Icon, title, detail, kind, retry,
}: {
  icon: LucideIcon;
  title: string;
  detail?: string;
  kind: "loading" | "empty" | "error";
  retry?: () => void;
}) {
  return (
    <div className={cn("admin-state", kind === "error" && "admin-state-error")} role={kind === "error" ? "alert" : kind === "loading" ? "status" : undefined}>
      <span className="admin-state-icon"><Icon size={19} aria-hidden className={kind === "loading" ? "animate-spin" : undefined} /></span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink">{title}</p>
        {detail ? <p className="mt-0.5 break-words text-sm text-ink-muted">{detail}</p> : null}
      </div>
      {retry ? <Button variant="outline" size="sm" onClick={retry}>Retry</Button> : null}
    </div>
  );
}

export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return <State kind="loading" icon={LoaderCircle} title={label} />;
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return <State kind="empty" icon={Inbox} title={title} detail={hint} />;
}

export function ErrorState({
  title = "Something went wrong", detail, onRetry,
}: { title?: string; detail?: string; onRetry?: () => void }) {
  return <State kind="error" icon={AlertCircle} title={title} detail={detail} retry={onRetry} />;
}

export function PermissionDeniedState({ hint }: { hint?: string }) {
  return <State kind="error" icon={LockKeyhole} title="Access denied" detail={hint ?? "Contact an owner to request access."} />;
}
