"use client";

import * as React from "react";
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import {
  ArrowUpDown,
  Eye,
  Edit,
  Trash2,
  Plus,
  MoreHorizontal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { DatePickerWithRange } from "@/components/Shared/DatePickerWithRange";
import type { DateRange } from "react-day-picker";
import {
  IStockAdjustment,
  StockAdjustmentDataTableProps,
} from "../types/stockTypes";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { deleteStockAdjustment } from "../lib/stockMutation";
import { toast } from "sonner";

export function StockAdjustmentDataTable({
  data,
  total,
  page,
  limit,
  totalPages,
}: StockAdjustmentDataTableProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const [dateRange, setDateRange] = React.useState<DateRange | undefined>({
    from: searchParams.get("start_date")
      ? new Date(searchParams.get("start_date")!)
      : undefined,
    to: searchParams.get("end_date")
      ? new Date(searchParams.get("end_date")!)
      : undefined,
  });
  const [typeFilter, setTypeFilter] = React.useState<string>(
    searchParams.get("type") || "all"
  );
  const [sorting, setSorting] = React.useState<SortingState>([]);

  const columns: ColumnDef<IStockAdjustment>[] = [
    {
      accessorKey: "created_at",
      header: ({ column }) => {
        return (
          <div
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="flex cursor-pointer items-center gap-2"
          >
            Date
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </div>
        );
      },
      cell: ({ row }) => (
        <div>{new Date(row.getValue("created_at")).toLocaleDateString()}</div>
      ),
      enableSorting: true,
    },
    {
      accessorKey: "items",
      header: ({ column }) => {
        return (
          <div
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="flex cursor-pointer items-center gap-2"
          >
            Items
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </div>
        );
      },
      cell: ({ row }) => (
        <div className="text-center">
          {Array.isArray(row.getValue("items"))
            ? (row.getValue("items") as unknown[]).length
            : 0}
        </div>
      ),
      enableSorting: true,
    },
    {
      accessorKey: "addedBy",
      header: "Added By",
      cell: ({ row }) => {
        const stock = row.original;
        return (
          <div>
            {stock.is_deleted ? (
              <p className="text-yellow-600">
                The item is deleted by{" "}
                {typeof stock.deleted_by === "object" &&
                stock.deleted_by !== null &&
                "name" in stock.deleted_by
                  ? (stock.deleted_by as { name?: string }).name || "N/A"
                  : "N/A"}
              </p>
            ) : (
              row.getValue("addedBy")
            )}
          </div>
        );
      },
    },
    {
      accessorKey: "note",
      header: "Note",
      cell: ({ row }) => (
        <div className="max-w-[200px] truncate">{row.getValue("note")}</div>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const stock = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="h-8 w-8 p-0 cursor-pointer hover:bg-muted"
              >
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() =>
                  router.push(
                    `/admin/inventory/stock-adjustment/${stock._id}/view`
                  )
                }
                className="cursor-pointer"
              >
                <Eye className="mr-2 h-4 w-4" />
                View Details
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => handleDelete(String(stock._id))}
                className="text-destructive cursor-pointer"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];
  const handleDelete = async (id: string) => {
    const response = await deleteStockAdjustment(id);
    if (response?.success) {
      router.refresh();
      toast.success("Stock adjustment deleted successfully");
    } else {
      toast.error("Failed to delete stock adjustment");
    }
  };

  const updateSearchParams = (
    newParams: Record<string, string | number | undefined>
  ) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(newParams).forEach(([key, value]) => {
      if (value === undefined || value === "") {
        params.delete(key);
      } else {
        params.set(key, String(value));
      }
    });
    router.push(`${pathname}?${params.toString()}`);
  };

  const resetFilters = () => {
    setDateRange(undefined);
    setTypeFilter("all");
    updateSearchParams({
      start_date: undefined,
      end_date: undefined,
      type: undefined,
      page: "1",
    });
  };

  const table = useReactTable({
    data,
    columns,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(), // Disable client-side sorting
    manualPagination: true, // Server-side pagination
    pageCount: totalPages,
    state: {
      sorting,
      pagination: {
        pageIndex: page - 1,
        pageSize: limit,
      },
    },
    onPaginationChange: (updater) => {
      const newState =
        typeof updater === "function"
          ? updater(table.getState().pagination)
          : updater;
      updateSearchParams({
        page: String(newState.pageIndex + 1),
        limit: String(newState.pageSize),
      });
    },
  });
  return (
    <div className="w-full space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
          Adjustments
        </h2>
        <Button
          onClick={() =>
            router.push("/admin/inventory/stock-adjustment/create")
          }
          className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-lg"
        >
          <Plus className="mr-2 h-4 w-4" />
          Create Adjustment
        </Button>
      </div>
      {/* Filters */}
      <div className=" flex items-end  gap-4 p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl border border-purple-100">
        <div className="space-y-2 col-span-1 ">
          <label className="text-sm font-medium text-gray-700">
            Date Range
          </label>
          <DatePickerWithRange
            date={dateRange}
            setDate={(newDate) => {
              setDateRange(newDate);
              updateSearchParams({
                start_date: newDate?.from?.toISOString().split("T")[0],
                end_date: newDate?.to?.toISOString().split("T")[0],
              });
            }}
          />
        </div>

        <div className="space-y-2 ">
          <label className="text-sm font-medium text-gray-700">Type</label>
          <Select
            value={typeFilter}
            onValueChange={(value) => {
              setTypeFilter(value);
              updateSearchParams({ type: value === "all" ? undefined : value });
            }}
          >
            <SelectTrigger className="bg-white border-purple-200 focus:border-purple-400 w-28">
              <SelectValue placeholder="All" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="increase">Increase</SelectItem>
              <SelectItem value="decrease">Decrease</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-end col-span-1">
          <Button
            variant="outline"
            onClick={resetFilters}
            className="w-full bg-white border-purple-200 text-purple-700 hover:bg-purple-50"
          >
            Reset Filter
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <div className="flex items-center space-x-2">
            <span className="text-sm text-gray-600">Show</span>
            <Select
              value={(limit || 10).toString()}
              onValueChange={(value) => {
                updateSearchParams({ limit: value, page: "1" });
              }}
            >
              <SelectTrigger className="h-8 w-[70px]">
                <SelectValue placeholder={limit} />
              </SelectTrigger>
              <SelectContent side="top">
                {[10, 20, 30, 40, 50].map((pageSize) => (
                  <SelectItem key={pageSize} value={`${pageSize}`}>
                    {pageSize}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="text-sm text-gray-600">entries</span>
          </div>
        </div>

        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="bg-gray-50">
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    className="font-semibold text-gray-700"
                  >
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
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                  className="hover:bg-gray-50"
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
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center text-gray-500"
                >
                  No data available in table
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200">
          <div className="text-sm text-gray-600">
            Showing {(page - 1) * limit + 1} to {Math.min(page * limit, total)}{" "}
            of {total} entries
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => updateSearchParams({ page: String(page - 1) })}
              disabled={page === 1}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => updateSearchParams({ page: String(page + 1) })}
              disabled={page === totalPages}
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
