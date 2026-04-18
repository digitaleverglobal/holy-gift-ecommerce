"use client";
import React, { useEffect, useState } from "react";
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
  AlertTriangle,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import Pagination from "@/components/Shared/Pagination";
import { toast } from "sonner";
import ManufactureForm from "./ManufactureForm";
import { IProductVariant } from "../../types/products.types";
import api from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// Types based on your schema
export interface IInputProduct {
  productVariant:
    | string
    | {
        _id: string;
        SKU: string;
        product_unit: string;
        stock: number;
        product_id?: {
          _id: string;
          title: string;
        };
      };
  quantity: number;
}

export interface IManufacture {
  _id: string;
  inputProducts: IInputProduct[];
  outputProductVariant: string;
  totalOutput: number;
  note?: string;
  status: "completed" | "pending" | "cancelled";
  created_at: Date;
  updated_at: Date;
  inputProductVariantDetails?: Array<{
    _id: string;
    SKU: string;
    product_unit: string;
    stock: number;
    product_id?: {
      _id: string;
      title: string;
    };
  }>;
  outputProductVariantDetails?: {
    _id: string;
    SKU: string;
    product_unit: string;
    stock: number;
    product_id?: {
      _id: string;
      title: string;
    };
  };
}

interface ManufacturingTableProps {
  data: IManufacture[];
  total: number;
  page: number;
  finalProductVariants: IProductVariant[];
  rawMaterialVariants: IProductVariant[];
}

// Confirmation Modal Component
interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmText: string;
  cancelText?: string;
  variant?: "default" | "destructive";
  isLoading?: boolean;
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText,
  cancelText = "Cancel",
  variant = "default",
  isLoading = false,
}) => {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div
              className={`rounded-full p-2 ${
                variant === "destructive"
                  ? "bg-red-100 text-red-600"
                  : "bg-amber-100 text-amber-600"
              }`}
            >
              <AlertTriangle className="h-5 w-5" />
            </div>
            <DialogTitle>{title}</DialogTitle>
          </div>
          <DialogDescription className="pt-2">{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex flex-row justify-end gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isLoading}
          >
            {cancelText}
          </Button>
          <Button
            type="button"
            variant={variant === "destructive" ? "destructive" : "default"}
            onClick={onConfirm}
            disabled={isLoading}
          >
            {isLoading ? "Processing..." : confirmText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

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
  finalProductVariants,
  rawMaterialVariants,
}) => {
  const limitOptions = [10, 25, 50, 100];
  const searchParams = useSearchParams();
  const router = useRouter();

  const [query, setQuery] = React.useState("");
  const [limit, setLimit] = React.useState(10);
  const [selectedRows, setSelectedRows] = React.useState<IManufacture[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);

  // Confirmation modal states
  const [confirmationModal, setConfirmationModal] = useState<{
    isOpen: boolean;
    type:
      | "complete-single"
      | "cancel-single"
      | "delete-single"
      | "complete-bulk"
      | "cancel-bulk"
      | "delete-bulk"
      | null;
    data: IManufacture | IManufacture[] | null;
  }>({
    isOpen: false,
    type: null,
    data: null,
  });

  // Open confirmation modal
  const openConfirmationModal = (
    type: typeof confirmationModal.type,
    data: IManufacture | IManufacture[]
  ) => {
    setConfirmationModal({
      isOpen: true,
      type,
      data,
    });
  };

  // Close confirmation modal
  const closeConfirmationModal = () => {
    setConfirmationModal({
      isOpen: false,
      type: null,
      data: null,
    });
  };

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
      closeConfirmationModal();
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
      closeConfirmationModal();
    }
  };

  // Delete single manufacturing record
  const handleDelete = async (manufactureId: string) => {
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
      closeConfirmationModal();
    }
  };

  // Bulk delete manufacturing records
  const handleBulkDelete = async () => {
    if (selectedRows.length === 0) return;

    setIsLoading(true);
    try {
      const response = await api.post("/products/manufacture/bulk", {
        ids: selectedRows.map((row) => row._id),
      });

      if (response.status === 200) {
        const result = response.data.data;

        toast.success("Bulk Delete Completed", {
          description: `Successfully deleted ${selectedRows.length} manufacturing records.`,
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
      closeConfirmationModal();
    }
  };

  // Handle confirmation
  const handleConfirm = () => {
    const { type, data } = confirmationModal;

    switch (type) {
      case "complete-single":
        if (data && !Array.isArray(data)) {
          handleComplete(data._id);
        }
        break;
      case "cancel-single":
        if (data && !Array.isArray(data)) {
          handleCancel(data._id);
        }
        break;
      case "delete-single":
        if (data && !Array.isArray(data)) {
          handleDelete(data._id);
        }
        break;
      case "delete-bulk":
        if (Array.isArray(data)) {
          handleBulkDelete();
        }
        break;
      default:
        closeConfirmationModal();
    }
  };

  // Get modal content based on type
  const getModalContent = () => {
    const { type, data } = confirmationModal;

    switch (type) {
      case "complete-single":
        const singleComplete = data as IManufacture;
        return {
          title: "Mark as Completed",
          description: `Are you sure you want to mark this manufacturing process for "${
            singleComplete.outputProductVariantDetails?.product_id?.title ||
            "this product"
          }" as completed? This will update inventory levels.`,
          confirmText: "Mark as Completed",
          variant: "default" as const,
        };

      case "cancel-single":
        const singleCancel = data as IManufacture;
        return {
          title: "Cancel Process",
          description: `Are you sure you want to cancel the manufacturing process for "${
            singleCancel.outputProductVariantDetails?.product_id?.title ||
            "this product"
          }"? This action cannot be undone.`,
          confirmText: "Cancel Process",
          variant: "destructive" as const,
        };

      case "delete-single":
        const singleDelete = data as IManufacture;
        return {
          title: "Delete Record",
          description: `Are you sure you want to delete the manufacturing record for "${
            singleDelete.outputProductVariantDetails?.product_id?.title ||
            "this product"
          }"? This action cannot be undone.`,
          confirmText: "Delete Record",
          variant: "destructive" as const,
        };

      case "complete-bulk":
        const bulkComplete = data as IManufacture[];
        return {
          title: "Complete Selected Processes",
          description: `Are you sure you want to mark ${bulkComplete.length} manufacturing processes as completed? This will update inventory levels.`,
          confirmText: "Complete All",
          variant: "default" as const,
        };

      case "cancel-bulk":
        const bulkCancel = data as IManufacture[];
        return {
          title: "Cancel Selected Processes",
          description: `Are you sure you want to cancel ${bulkCancel.length} manufacturing processes? This action cannot be undone.`,
          confirmText: "Cancel All",
          variant: "destructive" as const,
        };

      case "delete-bulk":
        const bulkDelete = data as IManufacture[];
        return {
          title: "Delete Selected Records",
          description: `Are you sure you want to delete ${bulkDelete.length} manufacturing records? This action cannot be undone.`,
          confirmText: "Delete All",
          variant: "destructive" as const,
        };

      default:
        return {
          title: "Confirm Action",
          description: "Are you sure you want to proceed?",
          confirmText: "Confirm",
          variant: "default" as const,
        };
    }
  };

  const modalContent = getModalContent();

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
      header: "Input Product Variants",
      cell: ({ row }) => {
        const totalInputUnits = row.original.inputProducts.reduce(
          (sum, item) => sum + item.quantity,
          0
        );

        return (
          <div className="max-w-60 space-y-1">
            {row.original.inputProducts.map((input, idx) => {
              const variant =
                typeof input.productVariant === "string"
                  ? row.original.inputProductVariantDetails?.[idx]
                  : input.productVariant;

              return (
                <div
                  key={idx}
                  className="border-b last:border-0 pb-1 last:pb-0"
                >
                  <div className="font-medium text-sm">
                    {variant?.product_id?.title || "N/A"}
                  </div>
                  <div className="text-xs text-gray-500">
                    SKU: {variant?.SKU || "N/A"} | Unit:{" "}
                    {variant?.product_unit || "N/A"}
                  </div>
                  <div className="text-xs text-gray-500">
                    Qty: {input.quantity} | Stock: {variant?.stock || 0}
                  </div>
                </div>
              );
            })}
            <div className="text-sm font-semibold pt-1 border-t">
              Total Units: {totalInputUnits.toFixed(2)}
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "outputProduct",
      header: "Output Product Variant",
      cell: ({ row }) => (
        <div className="max-w-60">
          <div className="font-medium break-words whitespace-pre-wrap">
            {row.original.outputProductVariantDetails?.product_id?.title ||
              "N/A"}
          </div>
          <div className="text-sm text-gray-500">
            SKU: {row.original.outputProductVariantDetails?.SKU || "N/A"} |
            Unit:{" "}
            {row.original.outputProductVariantDetails?.product_unit || "N/A"}
          </div>
          <div className="text-sm font-semibold">
            Total Output: {row.original.totalOutput} | Stock:{" "}
            {row.original.outputProductVariantDetails?.stock || 0}
          </div>
        </div>
      ),
    },
    {
      accessorKey: "efficiency",
      header: "Efficiency",
      cell: ({ row }) => {
        const totalInputUnits = row.original.inputProducts.reduce(
          (sum, item) => sum + item.quantity,
          0
        );
        const efficiency =
          totalInputUnits > 0
            ? (row.original.totalOutput / totalInputUnits).toFixed(2)
            : "0.00";

        return (
          <div className="text-center">
            <div className="font-bold text-lg">{efficiency}</div>
            <div className="text-xs text-gray-500">Output per Unit</div>
          </div>
        );
      },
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
                  finalProductVariants={finalProductVariants}
                  rawMaterialVariants={rawMaterialVariants}
                  disabled={isLoading}
                />
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              {manufacture.status === "pending" && (
                <DropdownMenuItem
                  onClick={() =>
                    openConfirmationModal("complete-single", manufacture)
                  }
                  className="text-green-600 focus:text-green-600"
                  disabled={isLoading}
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Mark as Completed
                </DropdownMenuItem>
              )}

              {manufacture.status !== "cancelled" && (
                <DropdownMenuItem
                  onClick={() =>
                    openConfirmationModal("cancel-single", manufacture)
                  }
                  className="text-red-600 focus:text-red-600"
                  disabled={isLoading}
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  Cancel Process
                </DropdownMenuItem>
              )}

              <DropdownMenuSeparator />

              <DropdownMenuItem
                onClick={() =>
                  openConfirmationModal("delete-single", manufacture)
                }
                className="text-red-600 focus:text-red-600"
                disabled={isLoading}
              >
                <Trash2 className="h-4 w-4 mr-2" />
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
      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={confirmationModal.isOpen}
        onClose={closeConfirmationModal}
        onConfirm={handleConfirm}
        title={modalContent.title}
        description={modalContent.description}
        confirmText={modalContent.confirmText}
        variant={modalContent.variant}
        isLoading={isLoading}
      />

      <div className="overflow-hidden rounded-md border">
        <div className="flex flex-col items-start space-y-2 md:flex-row md:items-center justify-between py-4 gap-4">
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
                  onClick={() =>
                    openConfirmationModal("delete-bulk", selectedRows)
                  }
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
