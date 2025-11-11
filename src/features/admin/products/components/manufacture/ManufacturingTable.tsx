"use client";
import React, { useEffect } from "react";
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { useRouter, useSearchParams } from "next/navigation";
import { Checkbox } from "@/components/ui/checkbox";
import {
  MoreHorizontal,
  Eye,
  FileText,
  CheckCircle,
  XCircle,
  Clock,
  Trash2,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import Pagination from "@/components/Shared/Pagination";
import { toast } from "sonner";
import ManufactureForm from "./ManufactureForm";
import { Product } from "../../types/products.types";
import api from "@/lib/api";

// Types based on your schema
export interface IManufacture {
  _id: string;
  inputProducts: string;
  outputProduct: string;
  inputUnit: number;
  totalOutput: number;
  averageOutputPerUnit: number;
  note?: string;
  status: "completed" | "pending" | "cancelled";
  created_at: Date;
  updated_at: Date;
  inputProductDetails?: {
    _id: string;
    title: string;
    SKU: string;
  };
  outputProductDetails?: {
    _id: string;
    title: string;
    SKU: string;
  };
}

interface ManufacturingTableProps {
  data: IManufacture[];
  total: number;
  page: number;
  finalProducts: Product[];
  rawMaterials: Product[];
}

const statusColors: Record<string, string> = {
  completed: "bg-green-100 text-green-800",
  pending: "bg-amber-100 text-amber-800",
  cancelled: "bg-red-100 text-red-800",
};

const statusIcons: Record<string, React.ReactNode> = {
  completed: <CheckCircle className="h-4 w-4" />,
  pending: <Clock className="h-4 w-4" />,
  cancelled: <XCircle className="h-4 w-4" />,
};

const ManufacturingTable: React.FC<ManufacturingTableProps> = ({
  data,
  total,
  page,
  finalProducts,
  rawMaterials,
}) => {
  const limitOptions = [10, 25, 50, 100];
  const searchParams = useSearchParams();
  const router = useRouter();

  const [query, setQuery] = React.useState("");
  const [limit, setLimit] = React.useState(10);
  const [selectedRows, setSelectedRows] = React.useState<IManufacture[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);

  // API Error Handler
  const handleApiError = (error: any, defaultMessage: string) => {
    console.error("API Error:", error);

    if (error?.message) {
      toast.error(error.message);
    } else if (error?.response?.data?.error) {
      toast.error(error.response.data.error);
    } else {
      toast.error(defaultMessage);
    }
  };

  // API Success Handler
  const handleApiSuccess = (message: string, description?: string) => {
    toast.success(message, { description });
    router.refresh();
  };

  // Individual manufacturing process completion
  const handleComplete = async (manufactureId: string) => {
    setIsLoading(true);
    try {
      const response = await api.patch(
        `/products/manufacture/${manufactureId}`,
        { status: "completed" }
      );

      if (response.status === 200) {
        handleApiSuccess(
          "Manufacturing Completed",
          "Manufacturing process has been marked as completed."
        );
      } else {
        throw new Error("Failed to complete manufacturing");
      }
    } catch (error) {
      handleApiError(error, "Failed to complete manufacturing process");
    } finally {
      setIsLoading(false);
    }
  };

  // Individual manufacturing process cancellation
  const handleCancel = async (manufactureId: string) => {
    setIsLoading(true);
    try {
      const response = await api.patch(
        `/products/manufacture/${manufactureId}`,
        { status: "cancelled" }
      );

      if (response.status === 200) {
        handleApiSuccess(
          "Manufacturing Cancelled",
          "Manufacturing process has been cancelled."
        );
      } else {
        throw new Error("Failed to cancel manufacturing");
      }
    } catch (error) {
      handleApiError(error, "Failed to cancel manufacturing process");
    } finally {
      setIsLoading(false);
    }
  };

  // Bulk complete manufacturing processes
  const handleBulkComplete = async () => {
    if (selectedRows.length === 0) return;

    setIsLoading(true);
    try {
      const response = await api.patch("/api/manufacturing/bulk-complete", {
        ids: selectedRows.map((row) => row._id),
        status: "completed",
      });

      if (response.status === 200) {
        handleApiSuccess(
          "Bulk Update Completed",
          `${selectedRows.length} manufacturing processes have been completed.`
        );
        // Clear selection after successful bulk operation
        table.toggleAllPageRowsSelected(false);
      } else {
        throw new Error("Failed to complete bulk update");
      }
    } catch (error) {
      handleApiError(error, "Failed to complete bulk update");
    } finally {
      setIsLoading(false);
    }
  };

  // Bulk cancel manufacturing processes
  const handleBulkCancel = async () => {
    if (selectedRows.length === 0) return;

    setIsLoading(true);
    try {
      const response = await api.patch("/api/manufacturing/bulk-cancel", {
        ids: selectedRows.map((row) => row._id),
        status: "cancelled",
      });

      if (response.status === 200) {
        handleApiSuccess(
          "Bulk Cancellation Completed",
          `${selectedRows.length} manufacturing processes have been cancelled.`
        );
        // Clear selection after successful bulk operation
        table.toggleAllPageRowsSelected(false);
      } else {
        throw new Error("Failed to cancel bulk processes");
      }
    } catch (error) {
      handleApiError(error, "Failed to cancel bulk processes");
    } finally {
      setIsLoading(false);
    }
  };

  // In your ManufacturingTable component, add this function:

  const handleDelete = async (manufactureId: string) => {
    if (
      !confirm(
        "Are you sure you want to delete this manufacturing record? This action cannot be undone."
      )
    ) {
      return;
    }

    setIsLoading(true);
    try {
      const response = await api.delete(
        `/products/manufacture/${manufactureId}`
      );

      if (response.status === 200) {
        toast.success("Manufacturing record deleted successfully");
        router.refresh();
      } else {
        throw new Error("Failed to delete manufacturing record");
      }
    } catch (error: any) {
      console.error("Delete error:", error);

      if (error?.message?.includes("Insufficient output stock")) {
        toast.error("Cannot Delete Completed Process", {
          description: error.message,
          duration: 8000,
        });
      } else {
        handleApiError(error, "Failed to delete manufacturing record");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedRows.length === 0) return;

    // if (
    //   !confirm(
    //     `Are you sure you want to delete ${selectedRows.length} manufacturing records? This action cannot be undone.`
    //   )
    // ) {
    //   return;
    // }

    setIsLoading(true);
    try {
      const response = await api.post("/products/manufacture/bulk", {
        ids: selectedRows.map((row) => row._id),
      });

      if (response.status === 200) {
        const result = response.data.data;

        toast.success("Bulk Delete Completed", {
          description: `Successfully deleted  manufacturing records.`,
        });

        router.refresh();
        // Clear selection after bulk operation
        table.toggleAllPageRowsSelected(false);
      } else {
        throw new Error("Failed to perform bulk delete");
      }
    } catch (error) {
      handleApiError(error, "Failed to perform bulk delete");
    } finally {
      setIsLoading(false);
    }
  };

  const columns: ColumnDef<IManufacture>[] = [
    {
      accessorKey: "sl",
      header: "SL",
      cell: ({ row }) => row.index + 1,
    },
    {
      id: "select",
      header: ({ table }) => (
        <div className="">
          <Checkbox
            checked={
              table.getIsAllPageRowsSelected() ||
              (table.getIsSomePageRowsSelected() && "indeterminate")
            }
            className="cursor-pointer border-primary"
            onCheckedChange={(value) =>
              table.toggleAllPageRowsSelected(!!value)
            }
            aria-label="Select all"
          />{" "}
          Select
        </div>
      ),
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => row.toggleSelected(!!value)}
            aria-label="Select row"
            className="cursor-pointer border-primary"
          />
        </div>
      ),
      enableSorting: false,
      enableHiding: false,
    },
    {
      accessorKey: "created_at",
      header: "Create Date",
      cell: ({ row }) => new Date(row.original.created_at).toLocaleDateString(),
    },
    {
      accessorKey: "updated_at",
      header: "Last Update",
      cell: ({ row }) => new Date(row.original.updated_at).toLocaleDateString(),
    },
    {
      accessorKey: "inputProduct",
      header: "Input Product",
      cell: ({ row }) => (
        <div className="max-w-60">
          <div className="font-medium">
            {row.original.inputProductDetails?.title || "N/A"}
          </div>
          <div className="text-sm text-gray-500">
            SKU: {row.original.inputProductDetails?.SKU || "N/A"}
          </div>
          <div className="text-sm font-semibold">
            Units: {row.original.inputUnit}
          </div>
        </div>
      ),
    },
    {
      accessorKey: "outputProduct",
      header: "Output Product",
      cell: ({ row }) => (
        <div className="max-w-60">
          <div className="font-medium break-words whitespace-pre-wrap">
            {row.original.outputProductDetails?.title || "N/A"}
          </div>
          <div className="text-sm font-semibold">
            Total: {row.original.totalOutput}
          </div>
        </div>
      ),
    },
    {
      accessorKey: "efficiency",
      header: "Efficiency",
      cell: ({ row }) => (
        <div className="text-center">
          <div className="font-bold text-lg">
            {row.original.averageOutputPerUnit.toFixed(2)}
          </div>
          <div className="text-xs text-gray-500">Output per Unit</div>
        </div>
      ),
    },
    {
      accessorKey: "note",
      header: "Note",
      cell: ({ row }) => (
        <div className="max-w-60 whitespace-normal break-words">
          {row.original.note || "-"}
        </div>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const colorClass = statusColors[row.original.status];
        const icon = statusIcons[row.original.status];

        return (
          <div className="flex items-center gap-2">
            {icon}
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${colorClass}`}
            >
              {row.original.status}
            </span>
          </div>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      enableHiding: false,
      cell: ({ row }) => {
        const manufacture = row.original;

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="h-8 w-8 p-0"
                disabled={isLoading}
              >
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="max-w-56">
              <DropdownMenuLabel>Manufacturing Actions</DropdownMenuLabel>
              <DropdownMenuSeparator />

              <DropdownMenuItem asChild>
                <ManufactureForm
                  manufacture={manufacture}
                  finalProducts={finalProducts}
                  rawMaterials={rawMaterials}
                  disabled={isLoading}
                />
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              {manufacture.status === "pending" && (
                <DropdownMenuItem
                  onClick={() => handleComplete(manufacture._id)}
                  className="text-green-600 focus:text-green-600"
                  disabled={isLoading}
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Mark as Completed
                </DropdownMenuItem>
              )}

              {manufacture.status !== "cancelled" && (
                <DropdownMenuItem
                  onClick={() => handleCancel(manufacture._id)}
                  className="text-red-600 focus:text-red-600"
                  disabled={isLoading}
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  Cancel Process
                </DropdownMenuItem>
              )}

              <DropdownMenuSeparator />

              <DropdownMenuItem
                onClick={() => handleDelete(manufacture._id)}
                className="text-red-600 focus:text-red-600"
                disabled={isLoading}
              >
                <XCircle className="h-4 w-4 mr-2" />
                Delete Record
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    pageCount: Math.ceil(total / limit),
    manualPagination: true,
    state: {
      pagination: {
        pageIndex: page - 1,
        pageSize: limit,
      },
    },
  });

  useEffect(() => {
    setSelectedRows(
      table.getSelectedRowModel().rows.map((row) => row.original)
    );
  }, [table.getSelectedRowModel().rows]);

  useEffect(() => {
    setQuery(searchParams.get("query") || "");
  }, [searchParams]);

  useEffect(() => {
    setLimit(
      searchParams.get("limit") ? Number(searchParams.get("limit")) : 10
    );
  }, [searchParams]);

  useEffect(() => {
    const handler = setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      if (query) {
        params.set("query", query);
      } else {
        params.delete("query");
      }
      router.replace(`?${params.toString()}`);
    }, 300);
    return () => clearTimeout(handler);
  }, [query, router]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set("limit", String(limit));
    router.replace(`?${params.toString()}`);
  }, [limit, router]);

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(event.target.value);
  };

  return (
    <div className="">
      <div className="overflow-hidden rounded-md border">
        <div className="flex items-center justify-between py-4 gap-4">
          <Input
            placeholder="Search manufacturing records..."
            value={query}
            onChange={handleSearchChange}
            className="max-w-80"
            disabled={isLoading}
          />
          <div className="flex items-center gap-4">
            {selectedRows.length > 0 && (
              <div className="flex items-center gap-2">
                <Button
                  onClick={handleBulkComplete}
                  variant="outline"
                  className="text-green-600 border-green-600 hover:bg-green-50"
                  disabled={isLoading}
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Complete Selected ({selectedRows.length})
                </Button>
                <Button
                  onClick={handleBulkCancel}
                  variant="outline"
                  className="text-red-600 border-red-600 hover:bg-red-50"
                  disabled={isLoading}
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  Cancel Selected ({selectedRows.length})
                </Button>{" "}
                <Button
                  onClick={handleBulkDelete}
                  variant="outline"
                  className="text-red-600 border-red-600 hover:bg-red-50"
                  disabled={isLoading}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Selected ({selectedRows.length})
                </Button>
              </div>
            )}
            <div className="flex items-center gap-2">
              <label htmlFor="limit" className="text-sm font-medium">
                Show
              </label>
              <select
                id="limit"
                value={limit}
                onChange={(e) => setLimit(Number(e.target.value))}
                className="border rounded px-2 py-1"
                disabled={isLoading}
              >
                {limitOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              <label htmlFor="limit" className="text-sm font-medium">
                entries
              </label>
            </div>
          </div>
        </div>
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead key={header.id}>
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                  className={
                    row.original.status === "completed"
                      ? "bg-green-50 hover:bg-green-100"
                      : row.original.status === "cancelled"
                        ? "bg-red-50 hover:bg-red-100"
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
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center"
                >
                  No manufacturing records found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <Pagination
        pagination={{
          page: page,
          limit: limit,
          total: total,
          totalPages: Math.ceil(total / limit),
        }}
        currentPage={page}
        updateQuery={(key, value) => {
          const params = new URLSearchParams(window.location.search);
          params.set(key, value);
          router.replace(`?${params.toString()}`);
        }}
      />
    </div>
  );
};

export default ManufacturingTable;
