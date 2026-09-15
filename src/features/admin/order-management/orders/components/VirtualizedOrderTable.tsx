"use client";
import React, { useEffect, useMemo, useState } from "react";
import { TableVirtuoso, type TableComponents } from "react-virtuoso";
import { TableCell, TableHead, TableRow } from "@/components/ui/table";
import {
  type ColumnDef,
  type Row,
  type Table,
  flexRender,
} from "@tanstack/react-table";

type OrderRow = { _id: string; is_duplicate?: boolean };
type DisplayRow<T> = { row: Row<T>; expanded: boolean };
type TableContext<T> = { table: Table<T>; rowSelection: Record<string, boolean> };

function createComponents<T extends OrderRow>(): TableComponents<
  DisplayRow<T>,
  TableContext<T>
> {
  return {
    Table: ({ context, children, style, ...props }) => (
      <table
        {...props}
        className="w-full table-fixed caption-bottom text-sm border-separate border-spacing-0"
        style={{ ...style, minWidth: context?.table.getTotalSize() }}
      >
        {/* Keep widths independent of whichever rows Virtuoso has mounted. */}
        <colgroup>
          {context?.table.getVisibleLeafColumns().map((column) => (
            <col key={column.id} style={{ width: column.getSize() }} />
          ))}
        </colgroup>
        {children}
      </table>
    ),
    TableRow: ({ item, context: _context, ...props }) => (
      <tr
        {...props}
        data-state={item.row.getIsSelected() ? "selected" : undefined}
        className={
          item.row.original.is_duplicate
            ? "bg-yellow-600/20"
            : "hover:bg-muted/50"
        }
      />
    ),
  };
}

export function VirtualizedTable<T extends OrderRow>({
  columns,
  data,
  className = "",
  renderExpandedRow,
  expandedRowId,
  table,
  onVisibleOrdersChange,
}: {
  columns: ColumnDef<T>[];
  data: T[];
  className?: string;
  renderExpandedRow?: (row: T) => React.ReactNode;
  expandedRowId: string | null;
  onRowClick?: (row: T) => void;
  table: Table<T>;
  onVisibleOrdersChange?: (ids: string[]) => void;
}) {
  const components = useMemo(() => createComponents<T>(), []);
  const [range, setRange] = useState({ startIndex: 0, endIndex: 9 });
  // TanStack's table object is stable across sorting/selection changes. Read its
  // current row model, never memoize it solely by the table instance.
  const rows = table.getRowModel().rows;
  const displayed = useMemo(
    () =>
      rows.flatMap((row) => [
        { row, expanded: false },
        ...(renderExpandedRow && expandedRowId === row.original._id
          ? [{ row, expanded: true }]
          : []),
      ]),
    [rows, expandedRowId, renderExpandedRow],
  );
  useEffect(() => {
    const visible = displayed.slice(
      Math.max(0, range.startIndex - 3),
      range.endIndex + 4,
    );
    onVisibleOrdersChange?.([
      ...new Set(visible.map((item) => item.row.original._id)),
    ]);
  }, [displayed, range, onVisibleOrdersChange]);

  return (
    <div className={className}>
      {data.length === 0 ? (
        <p className="p-6 text-center">No results.</p>
      ) : (
        <TableVirtuoso
          style={{ height: 600 }}
          data={displayed}
          components={components}
          context={{ table, rowSelection: table.getState().rowSelection }}
          computeItemKey={(_, item) =>
            `${item.row.original._id}:${item.expanded ? "details" : "order"}`
          }
          rangeChanged={setRange}
          increaseViewportBy={200}
          fixedHeaderContent={() =>
            table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="bg-white">
                {group.headers.map((header) => (
                  <TableHead key={header.id} colSpan={header.colSpan}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))
          }
          itemContent={(_, item) =>
            item.expanded ? (
              <TableCell colSpan={columns.length} className="bg-gray-50">
                {renderExpandedRow?.(item.row.original)}
              </TableCell>
            ) : (
              item.row
                .getVisibleCells()
                .map((cell) => (
                  <TableCell
                    key={cell.id}
                    className="whitespace-normal break-words"
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))
            )
          }
        />
      )}
    </div>
  );
}

export function shouldUseVirtualized(rowCount: number, threshold = 100) {
  return rowCount > threshold;
}
