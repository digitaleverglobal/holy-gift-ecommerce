"use client";

import React, { useState } from "react";
import {
  ColumnFiltersState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { getColumns } from "./Column";
import { ReturnCollectionItem } from "../types/returnCollection.types";
import { PackageX, AlertTriangle } from "lucide-react";
import { handleReturnOrder } from "../server/handleReturnOrder";
import { handleDamagedOrder } from "../server/handleDamagedOrder";

interface CollectionTableProps {
  data?: ReturnCollectionItem[];
  onDataUpdate?: () => void;
}

const CollectionTable = ({
  data: externalData,
  onDataUpdate,
}: CollectionTableProps) => {
  const [data, setData] = useState<ReturnCollectionItem[]>(externalData || []);
  const [deletedIds, setDeletedIds] = useState<Set<string>>(new Set());
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFiltersState] = useState<ColumnFiltersState>(
    []
  );
  const [isProcessing, setIsProcessing] = useState(false);

  // Update data when external data changes
  React.useEffect(() => {
    if (externalData && externalData.length > 0) {
      console.log("\n=== COLLECTION TABLE - EXTERNAL DATA RECEIVED ===");
      console.log("Number of orders:", externalData.length);
      externalData.forEach((item, idx) => {
        console.log(
          `Table Order ${idx + 1} - Invoice: ${item.id}, Staff Notes: ${
            item.staffNotes?.length || 0
          }`
        );
        console.log(
          `Table Order ${idx + 1} - Staff Notes Data:`,
          item.staffNotes
        );
      });
      setData(externalData);
    }
  }, [externalData]);

  const handleDelete = (id: string, orderId: string) => {
    setDeletedIds((prev) => new Set(prev).add(id));
    toast.success(`Order ${orderId} marked for deletion`);
  };

  const handleUndo = (id: string, orderId: string) => {
    setDeletedIds((prev) => {
      const newSet = new Set(prev);
      newSet.delete(id);
      return newSet;
    });
    toast.info(`Order ${orderId} restored`);
  };

  const isDeleted = React.useCallback(
    (id: string) => deletedIds.has(id),
    [deletedIds]
  );

  // Handler for processing returns
  const handleReturnClick = async () => {
    // Filter out deleted items
    const activeOrders = data.filter((item) => !deletedIds.has(item.id));

    if (activeOrders.length === 0) {
      toast.error("No orders to process");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to mark ${activeOrders.length} order(s) as RETURNED? This will restore inventory stock.`
    );

    if (!confirmed) return;

    setIsProcessing(true);
    try {
      // Extract order IDs from active orders only
      const orderIds = activeOrders
        .map((item) => item.id)
        .filter((id) => id && !id.startsWith("temp-"));

      if (orderIds.length === 0) {
        toast.error("No valid orders found to process");
        return;
      }

      const result = await handleReturnOrder(orderIds);

      if (result.modifiedCount > 0) {
        toast.success(
          `Successfully processed ${result.modifiedCount} return(s) and restored inventory stock`,
          {
            description: `${result.totalProcessed} orders processed`,
            duration: 5000,
          }
        );

        // Clear the table data after successful processing
        setData([]);

        // Optionally trigger parent refresh
        if (onDataUpdate) {
          onDataUpdate();
        }
      } else {
        toast.warning("No orders were updated", {
          description: "Orders may have already been processed",
        });
      }
    } catch (error: any) {
      console.error("Error processing returns:", error);
      toast.error("Failed to process returns", {
        description: error.message || "Unknown error occurred",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Handler for processing damaged orders
  const handleDamageClick = async () => {
    // Filter out deleted items
    const activeOrders = data.filter((item) => !deletedIds.has(item.id));

    if (activeOrders.length === 0) {
      toast.error("No orders to process");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to mark ${activeOrders.length} order(s) as DAMAGED? Stock will NOT be restored (items are damaged).`
    );

    if (!confirmed) return;

    setIsProcessing(true);
    try {
      // Extract order IDs from active orders only
      const orderIds = activeOrders
        .map((item) => item.id)
        .filter((id) => id && !id.startsWith("temp-"));

      if (orderIds.length === 0) {
        toast.error("No valid orders found to process");
        return;
      }

      const result = await handleDamagedOrder(orderIds);

      if (result.modifiedCount > 0) {
        toast.success(
          `Successfully marked ${result.modifiedCount} order(s) as damaged`,
          {
            description: `${result.totalProcessed} orders processed. Stock NOT restored.`,
            duration: 5000,
          }
        );

        // Clear the table data after successful processing
        setData([]);

        // Optionally trigger parent refresh
        if (onDataUpdate) {
          onDataUpdate();
        }
      } else {
        toast.warning("No orders were updated", {
          description: "Orders may have already been processed",
        });
      }
    } catch (error: any) {
      console.error("Error processing damaged orders:", error);
      toast.error("Failed to process damaged orders", {
        description: error.message || "Unknown error occurred",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const columns = React.useMemo(
    () =>
      getColumns({
        onDelete: handleDelete,
        onUndo: handleUndo,
        isDeleted,
      }),
    [deletedIds]
  );

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFiltersState,
    state: {
      sorting,
      columnFilters,
    },
    initialState: {
      pagination: {
        pageSize: 10,
      },
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Return Collections</CardTitle>
        <CardDescription>
          Manage and track all return collection orders
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Table */}
          <div className="border rounded-lg">
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <TableHead key={header.id}>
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
              <TableBody>
                {table.getRowModel().rows?.length ? (
                  table.getRowModel().rows.map((row) => {
                    const isRowDeleted = deletedIds.has(row.original.id);
                    return (
                      <TableRow
                        key={row.id}
                        data-state={row.getIsSelected() && "selected"}
                        className={
                          isRowDeleted
                            ? "opacity-50 bg-red-100 dark:bg-red-950/20"
                            : ""
                        }
                      >
                        {row.getVisibleCells().map((cell) => (
                          <TableCell key={cell.id}>
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext()
                            )}
                          </TableCell>
                        ))}
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={columns.length}
                      className="h-24 text-center"
                    >
                      No return collections found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-2">
            <Button
              variant="default"
              className="gap-2 bg-green-600 hover:bg-green-700"
              onClick={handleReturnClick}
              disabled={
                data.filter((item) => !deletedIds.has(item.id)).length === 0 ||
                isProcessing
              }
            >
              <PackageX className="w-4 h-4" />
              {isProcessing
                ? "Processing..."
                : `Return (${
                    data.filter((item) => !deletedIds.has(item.id)).length
                  })`}
            </Button>
            <Button
              variant="destructive"
              className="gap-2"
              onClick={handleDamageClick}
              disabled={
                data.filter((item) => !deletedIds.has(item.id)).length === 0 ||
                isProcessing
              }
            >
              <AlertTriangle className="w-4 h-4" />
              {isProcessing
                ? "Processing..."
                : `Damage (${
                    data.filter((item) => !deletedIds.has(item.id)).length
                  })`}
            </Button>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between">
            <div className="text-sm text-muted-foreground">
              Showing{" "}
              {table.getState().pagination.pageIndex *
                table.getState().pagination.pageSize +
                1}{" "}
              to{" "}
              {Math.min(
                (table.getState().pagination.pageIndex + 1) *
                  table.getState().pagination.pageSize,
                data.length
              )}{" "}
              of {data.length} entries
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                Previous
              </Button>
              <div className="flex items-center gap-1">
                <span className="text-sm">
                  Page {table.getState().pagination.pageIndex + 1} of{" "}
                  {table.getPageCount()}
                </span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default CollectionTable;
