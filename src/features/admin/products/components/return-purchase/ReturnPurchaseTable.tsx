// features/admin/products/components/return-purchase/ReturnPurchaseTable.tsx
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
  CheckCircle,
  XCircle,
  Clock,
  Trash2,
  AlertTriangle,
  Eye,
  Package,
  User,
  FileText,
  Calendar,
  DollarSign,
  Hash,
  MessageSquare,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import Pagination from "@/components/Shared/Pagination";
import { toast } from "sonner";
import api from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import Image from "next/image";
import mongoose from "mongoose";
import { getFullUrl } from "@/lib/uploadToCloud";

// Types based on your return purchase schema
export interface IReturnPurchase {
  _id: string | mongoose.Types.ObjectId;
  type: "return-to-supplier" | "damage" | "exchange";
  supplier_id?: {
    _id: string;
    name: string;
    email: string;
    phone: number;
    address: string;
    previous_due: number;
  };
  date: Date;
  invoice_no?: string;
  return_total: number;
  suppliers_returnable_amount?: number;
  supplier_due_now?: number;
  supplier_total_due?: number;
  supplier_returned_amount?: number;
  note?: string;
  status: "pending" | "completed";
  items: Array<{
    variant_id: {
      _id: string;
      SKU: string;
      regular_price: number;
      stock: number;
      image_url?: string[];
      barcode?: string;
      unit_price: number;
      product_unit: string;
    };
    product_id: {
      _id: string;
      title: string;
      images: string[];
      slug: string;
      category_id?: {
        _id: string;
        name: string;
      };
      brand?: {
        _id: string;
        name: string;
      };
    };
    regular_price: number;
    return_unit: number;
    subtotal: number;
  }>;
  created_by?: {
    _id: string;
    name: string;
    email: string;
  };
  created_at: Date;
  updated_at: Date;
}

interface ReturnPurchaseTableProps {
  data: IReturnPurchase[];
  total: number;
  page: number;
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
        <DialogFooter className="flex flex-row justify-end gap-2 ">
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

// View Details Modal Component
interface ViewDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  returnPurchase: IReturnPurchase | null;
}

const ViewDetailsModal: React.FC<ViewDetailsModalProps> = ({
  isOpen,
  onClose,
  returnPurchase,
}) => {
  if (!returnPurchase) return null;

  const getTypeColor = (type: string) => {
    const typeColors = {
      "return-to-supplier": "bg-blue-100 text-blue-800 border-blue-200",
      damage: "bg-red-100 text-red-800 border-red-200",
      exchange: "bg-purple-100 text-purple-800 border-purple-200",
    };
    return (
      typeColors[type as keyof typeof typeColors] ||
      "bg-gray-100 text-gray-800 border-gray-200"
    );
  };

  const getStatusColor = (status: string) => {
    const statusColors = {
      completed: "bg-green-100 text-green-800 border-green-200",
      pending: "bg-amber-100 text-amber-800 border-amber-200",
    };
    return (
      statusColors[status as keyof typeof statusColors] ||
      "bg-gray-100 text-gray-800 border-gray-200"
    );
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "BDT",
    }).format(amount);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Return Purchase Details
          </DialogTitle>
          <DialogDescription>
            Detailed information about the return purchase
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Header Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Hash className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium">ID:</span>
                <span className="text-sm">{returnPurchase._id.toString()}</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium">Date:</span>
                <span className="text-sm">
                  {formatDate(returnPurchase.date)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium">Invoice No:</span>
                <span className="text-sm">
                  {returnPurchase.invoice_no || "N/A"}
                </span>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">Type:</span>
                <Badge
                  variant="outline"
                  className={getTypeColor(returnPurchase.type)}
                >
                  {returnPurchase.type.replace(/-/g, " ")}
                </Badge>
              </div>
              {returnPurchase.type === "exchange" && (
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">Status:</span>
                  <Badge
                    variant="outline"
                    className={getStatusColor(returnPurchase.status)}
                  >
                    {returnPurchase.status}
                  </Badge>
                </div>
              )}
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium">Total Amount:</span>
                <span className="text-sm font-semibold">
                  {formatCurrency(returnPurchase.return_total)}
                </span>
              </div>
            </div>
          </div>

          {/* Supplier Information */}
          {returnPurchase.supplier_id && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <User className="h-5 w-5" />
                Supplier Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 border rounded-lg">
                <div>
                  <p className="font-medium">
                    {returnPurchase.supplier_id.name}
                  </p>
                  <p className="text-sm text-gray-600">
                    {returnPurchase.supplier_id.email}
                  </p>
                  <p className="text-sm text-gray-600">
                    {returnPurchase.supplier_id.phone}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">
                    {returnPurchase.supplier_id.address}
                  </p>
                  <p className="text-sm font-medium mt-2">
                    Previous Due:{" "}
                    {formatCurrency(
                      returnPurchase.supplier_id.previous_due || 0
                    )}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Financial Summary for Return-to-Supplier */}
          {returnPurchase.type === "return-to-supplier" &&
            returnPurchase.supplier_id && (
              <div className="space-y-3">
                <h3 className="text-lg font-semibold">Financial Summary</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-blue-50 rounded-lg">
                  <div className="text-center">
                    <p className="text-sm text-gray-600">Returnable Amount</p>
                    <p className="font-semibold">
                      {formatCurrency(
                        returnPurchase.suppliers_returnable_amount || 0
                      )}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm text-gray-600">Supplier Due Now</p>
                    <p className="font-semibold">
                      {formatCurrency(returnPurchase.supplier_due_now || 0)}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm text-gray-600">Total Due</p>
                    <p className="font-semibold">
                      {formatCurrency(returnPurchase.supplier_total_due || 0)}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm text-gray-600">Returned Amount</p>
                    <p className="font-semibold">
                      {formatCurrency(
                        returnPurchase.supplier_returned_amount || 0
                      )}
                    </p>
                  </div>
                </div>
              </div>
            )}

          {/* Items List */}
          <div className="space-y-3">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Package className="h-5 w-5" />
              Return Items ({returnPurchase.items.length})
            </h3>
            <div className="space-y-3">
              {returnPurchase.items.map((item, index) => (
                <div key={index} className="border rounded-lg p-4">
                  <div className="flex items-start gap-4">
                    {/* Product Image */}
                    <div className="flex-shrink-0 w-16 h-16 relative bg-gray-100 rounded-lg overflow-hidden">
                      <Image
                        src={
                          getFullUrl(item.product_id?.images?.[0]) ||
                          "/placeholder-product.jpg"
                        }
                        alt={item.product_id?.title || "Product"}
                        fill
                        className="object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            "/placeholder-product.jpg";
                        }}
                      />
                    </div>

                    {/* Product Details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="font-semibold text-sm">
                            {item.product_id?.title || "Unknown Product"}
                          </h4>
                          <p className="text-xs text-gray-500">
                            SKU: {item.variant_id.SKU}
                          </p>
                          {item.variant_id.barcode && (
                            <p className="text-xs text-gray-500">
                              Barcode: {item.variant_id.barcode}
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="font-semibold">
                            {formatCurrency(item.subtotal)}
                          </p>
                          <p className="text-xs text-gray-500">
                            {item.return_unit} ×{" "}
                            {formatCurrency(item.regular_price)}
                          </p>
                        </div>
                      </div>

                      {/* Additional Product Info */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-2 text-xs">
                        <div>
                          <span className="text-gray-500">Category:</span>
                          <p>{item.product_id?.category_id?.name || "N/A"}</p>
                        </div>
                        <div>
                          <span className="text-gray-500">Brand:</span>
                          <p>{item.product_id?.brand?.name || "N/A"}</p>
                        </div>
                        <div>
                          <span className="text-gray-500">Unit Price:</span>
                          <p>{formatCurrency(item.variant_id.unit_price)}</p>
                        </div>
                        <div>
                          <span className="text-gray-500">Unit:</span>
                          <p>{item.variant_id.product_unit}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Note */}
          {returnPurchase.note && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Note
              </h3>
              <div className="p-4 border rounded-lg bg-gray-50">
                <p className="text-sm">{returnPurchase.note}</p>
              </div>
            </div>
          )}

          {/* System Information */}
          <div className="space-y-3">
            <h3 className="text-lg font-semibold">System Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 border rounded-lg text-sm">
              <div>
                <p className="text-gray-600">Created At</p>
                <p className="font-medium">
                  {formatDate(returnPurchase.created_at)}
                </p>
              </div>
              <div>
                <p className="text-gray-600">Last Updated</p>
                <p className="font-medium">
                  {formatDate(returnPurchase.updated_at)}
                </p>
              </div>
              {returnPurchase.created_by && (
                <div className="md:col-span-2">
                  <p className="text-gray-600">Created By</p>
                  <p className="font-medium">
                    {returnPurchase.created_by.name} (
                    {returnPurchase.created_by.email})
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const statusColors: Record<string, string> = {
  completed: "bg-green-100 text-green-800",
  pending: "bg-amber-100 text-amber-800",
};

const statusIcons: Record<string, React.ReactNode> = {
  completed: <CheckCircle className="h-4 w-4" />,
  pending: <Clock className="h-4 w-4" />,
};

const typeColors: Record<string, string> = {
  "return-to-supplier": "bg-blue-100 text-blue-800",
  damage: "bg-red-100 text-red-800",
  exchange: "bg-purple-100 text-purple-800",
};

const ReturnPurchaseTable: React.FC<ReturnPurchaseTableProps> = ({
  data,
  total,
  page,
}) => {
  const limitOptions = [10, 25, 50, 100];
  const searchParams = useSearchParams();
  const router = useRouter();

  const [query, setQuery] = React.useState("");
  const [limit, setLimit] = React.useState(10);
  const [selectedRows, setSelectedRows] = React.useState<IReturnPurchase[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);

  // Modal states
  const [confirmationModal, setConfirmationModal] = useState<{
    isOpen: boolean;
    type: "complete-single" | "delete-single" | "delete-bulk" | null;
    data: IReturnPurchase | IReturnPurchase[] | null;
  }>({
    isOpen: false,
    type: null,
    data: null,
  });

  const [viewDetailsModal, setViewDetailsModal] = useState<{
    isOpen: boolean;
    data: IReturnPurchase | null;
  }>({
    isOpen: false,
    data: null,
  });

  // Open confirmation modal
  const openConfirmationModal = (
    type: typeof confirmationModal.type,
    data: IReturnPurchase | IReturnPurchase[]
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

  // Open view details modal
  const openViewDetailsModal = (returnPurchase: IReturnPurchase) => {
    setViewDetailsModal({
      isOpen: true,
      data: returnPurchase,
    });
  };

  // Close view details modal
  const closeViewDetailsModal = () => {
    setViewDetailsModal({
      isOpen: false,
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

  // Update return purchase status (only for exchange type)
  const handleStatusUpdate = async (
    returnPurchaseId: string,
    status: "completed" | "pending"
  ) => {
    setIsLoading(true);
    try {
      const response = await api.patch(
        `/products/return-purchase/${returnPurchaseId}`,
        { status }
      );

      if (response.status === 200) {
        const action = status === "completed" ? "completed" : "set to pending";
        handleApiSuccess(
          `Return Purchase ${action.charAt(0).toUpperCase() + action.slice(1)}`,
          `Return purchase has been ${action}.`
        );
      } else {
        throw new Error(`Failed to ${status} return purchase`);
      }
    } catch (error) {
      handleApiError(error, `Failed to ${status} return purchase`);
    } finally {
      setIsLoading(false);
      closeConfirmationModal();
    }
  };

  // Delete single return purchase record
  const handleDelete = async (returnPurchaseId: string) => {
    setIsLoading(true);
    try {
      const response = await api.delete(
        `/products/return-purchase/${returnPurchaseId}`
      );

      if (response.status === 200) {
        toast.success("Return purchase record deleted successfully");
        router.refresh();
      } else {
        throw new Error("Failed to delete return purchase record");
      }
    } catch (error: any) {
      console.error("Delete error:", error);
      handleApiError(error, "Failed to delete return purchase record");
    } finally {
      setIsLoading(false);
      closeConfirmationModal();
    }
  };

  // Bulk delete return purchase records
  const handleBulkDelete = async () => {
    if (selectedRows.length === 0) return;

    setIsLoading(true);
    try {
      const response = await api.post("/products/return-purchase/bulk", {
        ids: selectedRows.map((row) => row._id),
      });

      if (response.status === 200) {
        toast.success("Bulk Delete Completed", {
          description: `Successfully deleted ${selectedRows.length} return purchase records.`,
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
          handleStatusUpdate(data._id.toString(), "completed");
        }
        break;
      case "delete-single":
        if (data && !Array.isArray(data)) {
          handleDelete(data._id.toString());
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
        const singleComplete = data as IReturnPurchase;
        return {
          title: "Mark as Completed",
          description: `Are you sure you want to mark this exchange return purchase as completed?`,
          confirmText: "Mark as Completed",
          variant: "default" as const,
        };

      case "delete-single":
        const singleDelete = data as IReturnPurchase;
        return {
          title: "Delete Return Purchase",
          description: `Are you sure you want to delete this return purchase record? This action cannot be undone.`,
          confirmText: "Delete Record",
          variant: "destructive" as const,
        };

      case "delete-bulk":
        const bulkDelete = data as IReturnPurchase[];
        return {
          title: "Delete Selected Records",
          description: `Are you sure you want to delete ${bulkDelete.length} return purchase records? This action cannot be undone.`,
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

  const columns: ColumnDef<IReturnPurchase>[] = [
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
      accessorKey: "type",
      header: "Return Type",
      cell: ({ row }) => {
        const type = row.original.type;
        const colorClass = typeColors[type] || "bg-gray-100 text-gray-800";
        return (
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${colorClass}`}
          >
            {type.replace(/-/g, " ")}
          </span>
        );
      },
    },
    {
      accessorKey: "supplier",
      header: "Supplier",
      cell: ({ row }) => (
        <div className="max-w-40">
          <div className="font-medium">
            {row.original.supplier_id?.name || "N/A"}
          </div>
          {row.original.supplier_id && (
            <div className="text-xs text-gray-500">
              Due: ৳
              {row.original.supplier_id.previous_due?.toFixed(2) || "0.00"}
            </div>
          )}
        </div>
      ),
    },
    {
      accessorKey: "items",
      header: "Items",
      cell: ({ row }) => (
        <div className="max-w-60">
          <div className="text-sm font-medium">
            {row.original.items.length} item(s)
          </div>
          <div className="text-xs text-gray-500">
            Total Qty:{" "}
            {row.original.items.reduce(
              (sum, item) => sum + item.return_unit,
              0
            )}
          </div>
          {row.original.items.slice(0, 2).map((item, index) => (
            <div key={index} className="text-xs truncate">
              • {item.product_id?.title || "Unknown Product"} - {item.return_unit} units
            </div>
          ))}
          {row.original.items.length > 2 && (
            <div className="text-xs text-gray-500">
              +{row.original.items.length - 2} more
            </div>
          )}
        </div>
      ),
    },
    {
      accessorKey: "return_total",
      header: "Total Amount",
      cell: ({ row }) => (
        <div className="font-semibold">
          ৳{row.original.return_total.toFixed(2)}
        </div>
      ),
    },
    {
      accessorKey: "supplier_returned_amount",
      header: "Returned Amount",
      cell: ({ row }) => (
        <div className="font-medium">
          {row.original.supplier_returned_amount
            ? `$${row.original.supplier_returned_amount.toFixed(2)}`
            : "-"}
        </div>
      ),
    },
    {
      accessorKey: "invoice_no",
      header: "Invoice No",
      cell: ({ row }) => (
        <div className="max-w-32 truncate">
          {row.original.invoice_no || "-"}
        </div>
      ),
    },
    {
      accessorKey: "note",
      header: "Note",
      cell: ({ row }) => (
        <div className="max-w-40 whitespace-normal break-words">
          {row.original.note || "-"}
        </div>
      ),
    },
    // Show status column only for exchange type
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        // Only show status for exchange type
        if (row.original.type !== "exchange") {
          return <div className="text-gray-400">-</div>;
        }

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
        const returnPurchase = row.original;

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
              <DropdownMenuLabel>Return Purchase Actions</DropdownMenuLabel>
              <DropdownMenuSeparator />

              <DropdownMenuItem
                onClick={() => openViewDetailsModal(returnPurchase)}
                className="cursor-pointer"
              >
                <Eye className="h-4 w-4 mr-2" />
                View Details
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              {/* Status update actions - only show for exchange type and pending status */}
              {returnPurchase.type === "exchange" &&
                returnPurchase.status === "pending" && (
                  <DropdownMenuItem
                    onClick={() =>
                      openConfirmationModal("complete-single", returnPurchase)
                    }
                    className="text-green-600 focus:text-green-600 cursor-pointer"
                    disabled={isLoading}
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Mark as Completed
                  </DropdownMenuItem>
                )}

              {/* For other types or completed exchanges, don't show status actions */}
              {returnPurchase.type === "exchange" &&
                returnPurchase.status === "completed" && (
                  <DropdownMenuItem
                    className="text-gray-400 cursor-not-allowed"
                    disabled
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Already Completed
                  </DropdownMenuItem>
                )}

              <DropdownMenuSeparator />

              <DropdownMenuItem
                onClick={() =>
                  openConfirmationModal("delete-single", returnPurchase)
                }
                className="text-red-600 focus:text-red-600 cursor-pointer"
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

      {/* View Details Modal */}
      <ViewDetailsModal
        isOpen={viewDetailsModal.isOpen}
        onClose={closeViewDetailsModal}
        returnPurchase={viewDetailsModal.data}
      />

      <div className="overflow-hidden rounded-md border bg-white/60">
        <div className="flex flex-col px-4 items-start space-y-2 md:flex-row md:items-center justify-between py-4 gap-4">
          <Input
            placeholder="Search return purchases..."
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
                    row.original.status === "completed" &&
                    row.original.type === "exchange"
                      ? "bg-green-50 hover:bg-green-100"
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
                  No return purchase records found.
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

export default ReturnPurchaseTable;
