import type { ReactNode } from "react";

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
  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-surface p-8 text-center text-sm text-ink-muted">
        {emptyHint}
      </div>
    );
  }
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-line bg-surface-muted/60">
            {columns.map((col) => (
              <th key={col.key} scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-line last:border-0 hover:bg-surface-muted/50">
              {columns.map((col) => (
                <td key={col.key} className="px-4 py-3 align-top">
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
