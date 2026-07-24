"use client";
import React, { useMemo, useRef } from "react";
import { TableVirtuoso } from "react-virtuoso";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ColumnDef, flexRender } from "@tanstack/react-table";
import { cn } from "@/lib/utils";

interface VirtualizedTableProps<T> {
  columns: ColumnDef<T>[];
  data: T[];
  className?: string;
  renderExpandedRow?: (row: T) => React.ReactNode;
  expandedRowId: string | null;
  onRowClick?: (row: T) => void;
  table: any; // Pass the table instance for proper column rendering
}

export function VirtualizedTable<T>({
  columns,
  data,
  className = "",
  renderExpandedRow,
  expandedRowId,
  onRowClick,
  table,
}: VirtualizedTableProps<T>) {
  const tableRef = useRef<HTMLTableElement>(null);

  // Memoize the table header using the table instance
  const tableHeader = useMemo(() => {
    if (!table) return null;
    const headerGroups = table.getHeaderGroups();
    return (
      <TableHeader>
        {headerGroups.map((headerGroup: any) => (
          <TableRow key={headerGroup.id}>
            {headerGroup.headers.map((header: any) => (
              <TableHead key={header.id} colSpan={header.colSpan}>
                {header.isPlaceholder
                  ? null
                  : flexRender(
                      header.column.columnDef.header,
                      header.getContext()
                    )}
              </TableHead>
            ))}
          </TableRow>
        ))}
      </TableHeader>
    );
  }, [table]);

  // Get the row model from table - this has all the processed rows with selection state, etc.
  const tableRows = useMemo(() => {
    if (!table) return [];
    return table.getRowModel().rows;
  }, [table, data]);

  if (tableRows.length === 0) {
    return (
      <div className={className}>
        <Table ref={tableRef}>
          {tableHeader}
          <TableBody>
            <TableRow>
              <TableCell colSpan={columns.length} className="h-24 text-center">
                No results.
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    );
  }

  // Memoize row content to prevent infinite re-renders
  const rowContent = useMemo(() => {
    return (index: number) => {
      const tableRow = tableRows[index];
      if (!tableRow) return null;
      const row = tableRow.original;
      const rowId = row._id || index;

      // Pre-render cells to avoid re-creating on each render
      const cells = tableRow.getVisibleCells().map((cell: any) => (
        <TableCell
          key={cell.id}
          className={cn(row.is_duplicate ? "bg-yellow-600/20" : "")}
        >
          {flexRender(cell.column.columnDef.cell, cell.getContext())}
        </TableCell>
      ));

      return (
        <React.Fragment key={tableRow.id}>
          <TableRow
            data-state={tableRow.getIsSelected() && "selected"}
            onClick={() => onRowClick?.(row)}
            className={cn(
              row.is_duplicate ? "bg-yellow-600/20" : "",
              "hover:bg-muted/50 cursor-pointer"
            )}
          >
            {cells}
          </TableRow>
          {renderExpandedRow && expandedRowId === rowId && (
            <TableRow>
              <TableCell colSpan={columns.length} className="bg-gray-50">
                {renderExpandedRow(row)}
              </TableCell>
            </TableRow>
          )}
        </React.Fragment>
      );
    };
  }, [tableRows, columns.length, expandedRowId, renderExpandedRow, onRowClick]);

  return (
    <div className={className}>
      <Table ref={tableRef}>
        {tableHeader}
      </Table>
      <TableVirtuoso
        style={{ height: 600 }}
        data={tableRows}
        itemContent={rowContent}
        components={{
          TableBody: React.forwardRef<
            HTMLTableSectionElement,
            React.HTMLAttributes<HTMLTableSectionElement>
          >((props, ref) => {
            return (
              <TableBody {...props} ref={ref}>
                {props.children}
              </TableBody>
            );
          }),
        }}
      />
    </div>
  );
}

// Helper function to conditionally render the virtualized table
export function shouldUseVirtualized(rowCount: number, threshold = 100) {
  return rowCount > threshold;
}
