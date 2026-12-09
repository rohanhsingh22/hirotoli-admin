import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { SanctionKind } from "@/types/admin";

export function SanctionDialog({
  kind,
  targetDisplayName,
  targetId,
  pending,
  serverError,
  onConfirm,
  onCancel,
}: {
  kind: SanctionKind;
  targetDisplayName: string;
  targetId: string;
  pending: boolean;
  serverError: string | null;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}) {
  const [reason, setReason] = useState("");
  const trimmed = reason.trim();
  const valid = trimmed.length >= 1 && trimmed.length <= 500;

  const title =
    kind === "ban"
      ? "Ban user"
      : kind === "unban"
        ? "Unban user"
        : kind === "mute"
          ? "Mute user"
          : "Unmute user";

  const destructive = kind === "ban" || kind === "mute";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onCancel}
    >
      <Card
        className="w-full max-w-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <CardHeader>
          <h2 className="text-base font-semibold">{title}</h2>
          <p className="text-sm text-ink-muted">
            {targetDisplayName} · <span className="font-mono text-xs">{targetId.slice(0, 8)}</span>
            {kind === "ban" ? " — sessions are revoked immediately and caches invalidated." : null}
            {kind === "mute" ? " — status change propagates on the short auth-cache TTL." : null}
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          <label className="block space-y-1 text-sm">
            <span className="font-medium">Reason (required, 1–500 chars, recorded in audit)</span>
            <textarea
              className="min-h-[96px] w-full rounded-xl border border-input bg-surface p-3 text-sm"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Policy category + justification, e.g. Repeated spam after warning (policy §3.2)"
              maxLength={500}
              disabled={pending}
            />
          </label>
          <p className="text-xs text-ink-muted">{trimmed.length}/500</p>
          {serverError ? (
            <p role="alert" className="rounded-xl border border-line bg-surface-hover p-3 text-sm">
              {serverError}
            </p>
          ) : null}
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={onCancel} disabled={pending}>
              Cancel
            </Button>
            <Button
              variant={destructive ? "destructive" : "default"}
              disabled={!valid || pending}
              onClick={() => onConfirm(trimmed)}
            >
              {pending ? "Working…" : `Confirm ${kind}`}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
