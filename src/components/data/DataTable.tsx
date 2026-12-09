import type { ReactNode } from "react";
import { ArrowLeftRight } from "lucide-react";
import { EmptyState } from "./States";

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
}

export function DataTable<T extends { id: string }>({
  columns,
  rows,
  emptyHint = "No rows yet.",
}: {
  columns: Column<T>[];
  rows: T[];
  emptyHint?: string;
}) {
  if (!rows.length) return <EmptyState title={emptyHint} />;

  return (
    <div>
      <div className="admin-table-scroll admin-panel" role="region" aria-label="Results table" tabIndex={0}>
      <table className="admin-table">
        <thead>
          <tr>
            {columns.map((column) => <th key={column.key} scope="col">{column.header}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              {columns.map((column) => <td key={column.key}>{column.render(row)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-muted sm:hidden"><ArrowLeftRight size={13} aria-hidden /> Scroll for more columns</p>
    </div>
  );
}
