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
  ArrowUp,
  ArrowDown,
  Eye,
  Trash2,
  Plus,
  MoreHorizontal,
  Calendar,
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
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "../../permission/lib/constants";
import { getFullUrl } from "@/lib/uploadToCloud";
import { Badge } from "@/components/ui/badge";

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

  // Initialize date range from query params with validation
  const initialDateRange = (() => {
    const startDate = searchParams?.get("start_date");
    const endDate = searchParams?.get("end_date");
    if (startDate && endDate) {
      const from = new Date(startDate);
      const to = new Date(endDate);
      // Ensure dates are valid
      if (!isNaN(from.getTime()) && !isNaN(to.getTime())) {
        return { from, to };
      }
    }
    return undefined;
  })();

  const [dateRange, setDateRange] = React.useState<DateRange | undefined>(
    initialDateRange
  );
  const [typeFilter, setTypeFilter] = React.useState<string>(
    searchParams?.get("type") || "all"
  );
  const [sorting, setSorting] = React.useState<SortingState>([]);

  const columns: ColumnDef<IStockAdjustment>[] = [
    {
      accessorKey: "created_at",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer hover:bg-muted"
          >
            Date
            {column.getIsSorted() === "desc" ? (
              <ArrowDown className="h-4 w-4" />
            ) : column.getIsSorted() === "asc" ? (
              <ArrowUp className="h-4 w-4" />
            ) : (
              <ArrowUpDown className="h-4 w-4 opacity-50" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => (
        <div className="cursor-pointer hover:text-primary transition-colors">
          {new Date(row.getValue("created_at")).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
          })}
        </div>
      ),
      enableSorting: true,
    },
    {
      accessorFn: (row) => row.items,
      id: "product_info",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer hover:bg-muted"
          >
            Product Information
            {column.getIsSorted() === "desc" ? (
              <ArrowDown className="h-4 w-4" />
            ) : column.getIsSorted() === "asc" ? (
              <ArrowUp className="h-4 w-4" />
            ) : (
              <ArrowUpDown className="h-4 w-4 opacity-50" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => {
        const items = row.original.items as any[];
        const variant = items?.[0]?.product_variant_id;
        const product = variant?.product_id;
        const attributes = variant?.attributes || [];

        return (
          <div className="flex items-start gap-2 md:gap-3 min-w-[250px] md:min-w-[300px]">
            {/* Product Image */}
            <div className="flex-shrink-0">
              {variant?.image_url && variant.image_url.length > 0 ? (
                <img
                  src={getFullUrl(variant.image_url[0])}
                  alt={product?.title || "Product"}
                  className="w-10 h-10 md:w-12 md:h-12 object-cover rounded border"
                />
              ) : (
                <div className="w-10 h-10 md:w-12 md:h-12 bg-gray-200 rounded border flex items-center justify-center text-xs text-gray-500">
                  No Image
                </div>
              )}
            </div>

            {/* Product Details */}
            <div className="flex-1 min-w-0">
              {/* Product Title */}
              <p className="font-medium text-xs md:text-sm truncate">
                {product?.title || "N/A"}
              </p>

              {/* SKU */}
              <p className="text-[10px] md:text-xs text-gray-500 mt-0.5">
                SKU: {variant?.SKU || "N/A"}
              </p>

              {/* Attributes */}
              {attributes.length > 0 && (
                <div className="flex flex-wrap gap-0.5 md:gap-1 mt-1">
                  {attributes.map((attr: any, index: number) => (
                    <Badge
                      key={index}
                      variant="outline"
                      className="text-[10px] md:text-xs py-0 px-1 md:px-1.5"
                    >
                      {attr.attribute_id?.name}:{" "}
                      {attr.attribute_item_id?.item_name}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      },
      enableSorting: true,
    },
    {
      accessorFn: (row) => row.items,
      id: "adjustment_type",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer hover:bg-muted "
          >
            Adjustment Type
            {column.getIsSorted() === "desc" ? (
              <ArrowDown className="h-4 w-4" />
            ) : column.getIsSorted() === "asc" ? (
              <ArrowUp className="h-4 w-4" />
            ) : (
              <ArrowUpDown className="h-4 w-4 opacity-50" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => {
        const items = row.original.items as any[];
        return (
          <div className="cursor-pointer hover:text-primary transition-colors ">
            {items?.[0]?.adjustment_type
              ? items[0].adjustment_type.charAt(0).toUpperCase() +
                items[0].adjustment_type.slice(1)
              : "N/A"}
          </div>
        );
      },
      enableSorting: true,
    },
    {
      accessorFn: (row) => row.items,
      id: "adjustment_quantity",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer hover:bg-muted"
          >
            Quantity
            {column.getIsSorted() === "desc" ? (
              <ArrowDown className="h-4 w-4" />
            ) : column.getIsSorted() === "asc" ? (
              <ArrowUp className="h-4 w-4" />
            ) : (
              <ArrowUpDown className="h-4 w-4 opacity-50" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => {
        const items = row.original.items as any[];
        return (
          <div className="text-left cursor-pointer hover:text-primary transition-colors">
            {items?.[0]?.adjustment_quantity || 0}
          </div>
        );
      },
      enableSorting: true,
    },
    {
      accessorKey: "note",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer hover:bg-muted"
          >
            Note
            {column.getIsSorted() === "desc" ? (
              <ArrowDown className="h-4 w-4" />
            ) : column.getIsSorted() === "asc" ? (
              <ArrowUp className="h-4 w-4" />
            ) : (
              <ArrowUpDown className="h-4 w-4 opacity-50" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => (
        <div className="max-w-[200px] truncate cursor-pointer hover:text-primary transition-colors">
          {row.getValue("note") || "N/A"}
        </div>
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
    const params = new URLSearchParams(searchParams?.toString() || "");
    Object.entries(newParams).forEach(([key, value]) => {
      if (value === undefined || value === "") {
        params.delete(key);
      } else {
        params.set(key, String(value));
      }
    });
    params.delete("page"); // Reset to page 1 on filter change
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const handleDateRangeChange = (range: DateRange | undefined) => {
    setDateRange(range);

    if (!range || !range.from) {
      updateSearchParams({ start_date: undefined, end_date: undefined });
      return;
    }

    const startDate = new Date(range.from);
    startDate.setHours(0, 0, 0, 0);

    const endDate = range.to ? new Date(range.to) : new Date(range.from);
    endDate.setHours(23, 59, 59, 999);

    updateSearchParams({
      start_date: startDate.toISOString(),
      end_date: endDate.toISOString(),
    });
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
    getSortedRowModel: getSortedRowModel(),
    manualPagination: true,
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight ">
            Stock Adjustments
          </h2>
          <p className="text-muted-foreground">
            Manage your stock adjustments effectively.
          </p>
        </div>
        <StrictUserPermissionsWrapper
          permission={PERMISSIONS.STOCK_ADJUSTMENT.VIEW}
        >
          <Button
            onClick={() =>
              router.push("/admin/inventory/stock-adjustment/create")
            }
            className=" cursor-pointer"
          >
            <Plus className=" h-4 w-4" />
            Create Adjustment
          </Button>
        </StrictUserPermissionsWrapper>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <div className="space-y-2 w-full sm:w-auto">
                <label className="text-sm font-medium text-gray-700">
                  Date Range
                </label>
                <DatePickerWithRange
                  date={dateRange}
                  setDate={handleDateRangeChange}
                  className="w-full sm:w-auto"
                />
              </div>
              <div className="space-y-2 w-full sm:w-auto">
                <label className="text-sm font-medium text-gray-700">
                  Type
                </label>
                <Select
                  value={typeFilter}
                  onValueChange={(value) => {
                    setTypeFilter(value);
                    updateSearchParams({
                      type: value === "all" ? undefined : value,
                    });
                  }}
                >
                  <SelectTrigger className="w-full sm:w-[200px] cursor-pointer">
                    <SelectValue placeholder="All" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" className="cursor-pointer">
                      All
                    </SelectItem>
                    <SelectItem value="increase" className="cursor-pointer">
                      Increase
                    </SelectItem>
                    <SelectItem value="decrease" className="cursor-pointer">
                      Decrease
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-end w-full sm:w-auto">
                <Button
                  variant="outline"
                  onClick={resetFilters}
                  className="w-full sm:w-auto bg-white border-purple-200 text-purple-700 hover:bg-purple-50 cursor-pointer"
                >
                  Reset Filter
                </Button>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-x-auto">
            <Table className="min-w-[800px]">
              <TableHeader className="bg-muted/60">
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <TableHead
                        key={header.id}
                        className="font-semibold text-gray-700 !text-left"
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
                  table.getRowModel().rows.map((row, rowIndex) => (
                    <TableRow
                      key={row.id}
                      data-state={row.getIsSelected() && "selected"}
                      className={`hover:bg-muted/50 ${
                        rowIndex % 2 === 1 ? "bg-yellow-100" : ""
                      }`}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id} className="text-left">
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
                      className="h-24 text-center"
                    >
                      No data available in table
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3">
            <div className="text-xs sm:text-sm text-gray-600 text-center sm:text-left">
              Showing {(page - 1) * limit + 1} to{" "}
              {Math.min(page * limit, total)} of {total} entries
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => updateSearchParams({ page: String(page - 1) })}
                disabled={page === 1}
                className="cursor-pointer"
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => updateSearchParams({ page: String(page + 1) })}
                disabled={page === totalPages}
                className="cursor-pointer"
              >
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
