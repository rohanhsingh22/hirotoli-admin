import { PageHeader } from "@/components/data/PageHeader";
import { EmptyState } from "@/components/data/States";
import { Badge } from "@/components/ui/badge";

export function PlaceholderPage({
  eyebrow,
  title,
  subtitle,
  phase,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  phase: string;
}) {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        subtitle={subtitle}
        actions={<Badge variant="outline">{phase}</Badge>}
      />
      <EmptyState
        title="Scoped to a later phase"
        hint="Route, nav entry, permission gate and empty state are wired in Phase 0. Data and actions arrive in the listed phase with backend contracts, tests and audit."
      />
    </div>
  );
}
