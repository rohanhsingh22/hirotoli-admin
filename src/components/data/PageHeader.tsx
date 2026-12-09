import type { ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="page-header">
      <div className="min-w-0">
        <p className="page-header-eyebrow">{eyebrow}</p>
        <h1 className="page-header-title mt-1.5">{title}</h1>
        {subtitle ? <p className="page-header-subtitle mt-2 max-w-3xl">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex max-w-full flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
