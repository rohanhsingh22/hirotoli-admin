import { Badge } from "@/components/ui/badge";

const VARIANT: Record<string, "brand" | "success" | "warning" | "danger" | "default" | "outline"> = {
  active: "success",
  open: "warning",
  reviewing: "brand",
  resolved: "success",
  rejected: "default",
  muted: "warning",
  banned: "danger",
  deleted: "outline",
  high: "danger",
  medium: "warning",
  low: "default",
};

export function StatusBadge({ status }: { status: string }) {
  return <Badge variant={VARIANT[status] ?? "default"} className="gap-1.5 capitalize"><span aria-hidden className="size-1.5 shrink-0 rounded-full bg-current" />{status.replaceAll("_", " ")}</Badge>;
}
