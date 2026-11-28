"use client";
import { useCan } from "@/hook/useCan";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Phone,
  MessageCircle,
  Copy,
  Calendar,
  Mail,
  MapPin,
  Package,
  MoreHorizontal,
  Edit,
  Trash2,
  Eye,
  Save,
  X,
} from "lucide-react";

import {
  formatDate,
  formatCurrency,
  formatSuccessRate,
  truncateText,
  formatOrderDate,
  getCustomerLevel,
  getCustomerLevelTitle,
  getCustomerLevelBadgeClass,
  getCustomerLevelIcon,
} from "../utils/customer";
import { toast } from "sonner";
import Pagination from "@/components/Shared/Pagination";
import { Customer } from "../types/customer";
import {
  updateCustomerTag,
  updateCustomerNotes,
  deleteCustomer,
} from "../lib/api/customerClient";
import { useRouter } from "next/navigation";

interface CustomerTableProps {
  customers: Customer[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  onPageChange: (key: string, value: string | null | undefined) => void;
  customerTags: Array<{ _id: string; name: string }>;
}

export function CustomerTable({
  customers,
  pagination,
  onPageChange,
  customerTags,
}: CustomerTableProps) {
  const router = useRouter();
  const can = useCan();
  const canContact = can(PERMISSIONS.CUSTOMER.CONTACT);
  const canEdit = can(PERMISSIONS.CUSTOMER.EDIT);
  const canDelete = can(PERMISSIONS.CUSTOMER.DELETE);

  // State for interactive features
  const [editingNotes, setEditingNotes] = useState<string | null>(null);
  const [notesInputs, setNotesInputs] = useState<Record<string, string>>({});
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    customerId: string | null;
  }>({
    open: false,
    customerId: null,
  });
  const [isLoading, setIsLoading] = useState<Record<string, boolean>>({});

  const handleCopyPhone = async (phone: string) => {
    try {
      // Try modern clipboard API first
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(phone);
        toast.success("Phone number copied to clipboard");
      } else {
        // Fallback method for older browsers or non-secure contexts
        const textArea = document.createElement("textarea");
        textArea.value = phone;
        textArea.style.position = "fixed";
        textArea.style.left = "-999999px";
        textArea.style.top = "-999999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();

        const successful = document.execCommand("copy");
        document.body.removeChild(textArea);

        if (successful) {
          toast.success("Phone number copied to clipboard");
        } else {
          toast.error("Failed to copy phone number");
        }
      }
    } catch (error) {
      console.error("Copy failed:", error);
      toast.error("Failed to copy phone number");
    }
  };

  const handleWhatsApp = (phone: string) => {
    const cleanPhone = phone.replace(/\D/g, "");
    window.open(`https://wa.me/${cleanPhone}`, "_blank");
  };

  const handleCall = (phone: string) => {
    window.open(`tel:${phone}`, "_self");
  };

  const handleEmail = (email: string) => {
    window.open(`mailto:${email}`, "_self");
  };

  // Handle tag update
  const handleTagUpdate = async (customerId: string, tagId: string | null) => {
    try {
      setIsLoading((prev) => ({ ...prev, [`tag-${customerId}`]: true }));
      await updateCustomerTag(customerId, tagId);
      toast.success("Customer tag updated successfully");
      // Refresh the page to show updated data
      router.refresh();
    } catch (error) {
      console.error("Error updating customer tag:", error);
      toast.error("Failed to update customer tag");
    } finally {
      setIsLoading((prev) => ({ ...prev, [`tag-${customerId}`]: false }));
    }
  };

  // Handle notes editing
  const handleNotesEdit = (customerId: string, currentNotes: string) => {
    setEditingNotes(customerId);
    setNotesInputs((prev) => ({ ...prev, [customerId]: currentNotes || "" }));
  };

  const handleNotesSave = async (customerId: string) => {
    try {
      setIsLoading((prev) => ({ ...prev, [`notes-${customerId}`]: true }));
      const notes = notesInputs[customerId] || "";
      await updateCustomerNotes(customerId, notes);
      toast.success("Customer notes updated successfully");
      setEditingNotes(null);
      // Refresh the page to show updated data
      router.refresh();
    } catch (error) {
      console.error("Error updating customer notes:", error);
      toast.error("Failed to update customer notes");
    } finally {
      setIsLoading((prev) => ({ ...prev, [`notes-${customerId}`]: false }));
    }
  };

  const handleNotesCancel = (customerId: string) => {
    setEditingNotes(null);
    setNotesInputs((prev) => ({ ...prev, [customerId]: "" }));
  };

  // Handle customer actions
  const handleEdit = (customerId: string) => {
    router.push(`/admin/customer-management/customers/edit/${customerId}`);
  };

  const handleViewOrders = (phone: string) => {
    router.push(`/admin/order-management?${new URLSearchParams({ query: phone })}`);
  };

  const handleDelete = (customerId: string) => {
    setDeleteDialog({ open: true, customerId });
  };

  const confirmDelete = async () => {
    if (!deleteDialog.customerId) return;

    try {
      setIsLoading((prev) => ({
        ...prev,
        [`delete-${deleteDialog.customerId}`]: true,
      }));
      await deleteCustomer(deleteDialog.customerId);
      toast.success("Customer deleted successfully");
      setDeleteDialog({ open: false, customerId: null });
      // Refresh the page to show updated data
      router.refresh();
    } catch (error) {
      console.error("Error deleting customer:", error);
      toast.error("Failed to delete customer");
    } finally {
      setIsLoading((prev) => ({
        ...prev,
        [`delete-${deleteDialog.customerId}`]: false,
      }));
    }
  };

  if (customers.length === 0) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="text-center text-gray-500">
            <Package className="mx-auto h-12 w-12 text-gray-300 mb-4" />
            <h3 className="text-lg font-medium mb-2">No customers found</h3>
            <p className="text-sm">
              Try adjusting your search criteria or filters.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }
  return (
    <Card className="shadow-sm border-0 ring-1 ring-gray-200 py-0">
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200">
                <TableHead className=" text-gray-800  min-w-[150px]">
                  Customer Info
                </TableHead>
                <TableHead className=" text-gray-800  text-center min-w-[120px]">
                  Orders
                </TableHead>
                <TableHead className=" text-gray-800  min-w-[100px]">
                  Level
                </TableHead>
                <TableHead className=" text-gray-800  min-w-[180px]">
                  Courier Success
                </TableHead>
                <TableHead className=" text-gray-800  min-w-[100px]">
                  Total
                </TableHead>
                <TableHead className=" text-gray-800  min-w-[180px]">
                  Recent Orders
                </TableHead>
                <TableHead className=" text-gray-800  min-w-[80px]">
                  Status
                </TableHead>

                <TableHead className=" text-gray-800  min-w-[150px]">
                  Address
                </TableHead>
                <TableHead className=" text-gray-800  min-w-[120px]">
                  Tags
                </TableHead>
                <TableHead className=" text-gray-800  min-w-[150px]">
                  Notes
                </TableHead>
                <TableHead className=" text-gray-800  min-w-[120px]">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.map((customer, index) => (
                <TableRow
                  key={customer.customer_id}
                  className={`hover:bg-blue-50 transition-all duration-200 border-b border-gray-100 ${
                    index % 2 === 0 ? "bg-white" : "bg-gray-50/30"
                  }`}
                >
                  {/* Customer Info */}
                  <TableCell className="py-4 px-6">
                    <div className="space-y-2">
                      <div>
                        <button
                          className="font-medium text-gray-900 cursor-pointer hover:underline"
                          onClick={() =>
                            handleViewOrders(customer.customer_info.phone)
                          }
                        >
                          {customer.customer_info.name}
                        </button>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-sm text-blue-600 font-medium">
                            {customer.customer_info.phone}
                          </span>
                          {canContact && (
                            <div className="flex gap-1">
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-6 w-6 p-0 hover:bg-blue-50"
                                onClick={() =>
                                  handleCall(customer.customer_info.phone)
                                }
                                title="Call"
                              >
                                <Phone className="h-3 w-3 text-blue-600" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-6 w-6 p-0 hover:bg-green-50"
                                onClick={() =>
                                  handleWhatsApp(customer.customer_info.phone)
                                }
                                title="WhatsApp"
                              >
                                <MessageCircle className="h-3 w-3 text-green-600" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-6 w-6 p-0 hover:bg-gray-50"
                                onClick={() =>
                                  handleCopyPhone(customer.customer_info.phone)
                                }
                                title="Copy Phone"
                              >
                                <Copy className="h-3 w-3 text-gray-600" />
                              </Button>
                            </div>
                          )}
                        </div>
                        {customer.customer_info.email && (
                          <div className="flex items-center gap-2">
                            <Mail className="h-3 w-3 text-gray-400" />
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-auto p-0 text-xs hover:underline text-gray-600"
                              onClick={() =>
                                handleEmail(customer.customer_info.email!)
                              }
                            >
                              {truncateText(
                                customer.customer_info.email || "",
                                20,
                              )}
                            </Button>
                          </div>
                        )}
                        <div className="flex items-center gap-1 mt-1 text-xs text-gray-500">
                          <Calendar className="h-3 w-3" />
                          <span>Joined {formatDate(customer.joined)}</span>
                        </div>
                      </div>
                    </div>
                  </TableCell>

                  {/* Orders */}
                  <TableCell className="text-center py-4 px-4">
                    <div className="space-y-1">
                      <div className="text-xl font-bold text-amber-500">
                        {customer.orders.total}
                      </div>
                      <div className="text-xs text-gray-500">
                        {customer.orders.completed} completed
                      </div>
                    </div>
                  </TableCell>
                  {/* Level */}
                  <TableCell className="py-4 px-4">
                    {(() => {
                      const level = getCustomerLevel(
                        customer.orders.completed,
                        customer.orders.cancelled,
                      );
                      const levelTitle = getCustomerLevelTitle(level);
                      const levelIcon = getCustomerLevelIcon(level);
                      return (
                        <Badge
                          variant="outline"
                          className={`text-xs ${getCustomerLevelBadgeClass(
                            level,
                          )}`}
                        >
                          {levelIcon && (
                            <span className="mr-1">{levelIcon}</span>
                          )}
                          {levelTitle}
                        </Badge>
                      );
                    })()}
                  </TableCell>

                  {/* Courier success, matching the Order Management table */}
                  <TableCell className="py-4 px-4">
                    {(() => {
                      const total = customer.orders.courier_total || 0;
                      const success =
                        customer.orders.successful_deliveries || 0;
                      const failed = customer.orders.failed_deliveries || 0;
                      const successPercent =
                        total > 0 ? (success / total) * 100 : 0;
                      const failedPercent =
                        total > 0 ? (failed / total) * 100 : 0;
                      return (
                        <div className="flex min-w-[200px] flex-col gap-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium">
                              {formatSuccessRate(customer.orders.success_rate)}
                            </span>
                            {total === 0 && (
                              <span className="text-gray-400">
                                No courier data
                              </span>
                            )}
                          </div>
                          <div className="flex h-2 w-full overflow-hidden rounded-lg bg-gray-200">
                            {total > 0 && (
                              <>
                                <div
                                  className="h-full bg-emerald-600"
                                  style={{ width: `${successPercent}%` }}
                                />
                                <div
                                  className="h-full bg-red-600"
                                  style={{ width: `${failedPercent}%` }}
                                />
                              </>
                            )}
                          </div>
                          <div className="flex justify-between gap-2 text-xs font-semibold">
                            <span>To: {total}</span>
                            <span className="text-emerald-600">
                              Su: {success}
                            </span>
                            <span className="text-red-600">Fa: {failed}</span>
                          </div>
                        </div>
                      );
                    })()}
                  </TableCell>

                  {/* Total Amount */}
                  <TableCell className="py-4 px-4">
                    <div className="font-semibold text-green-600">
                      {formatCurrency(customer.total_order_amount)}
                    </div>
                    <div className="text-xs text-gray-500">
                      Avg:{" "}
                      {formatCurrency(
                        customer.total_order_amount /
                          (customer.orders.total || 1),
                      )}
                    </div>
                  </TableCell>

                  {/* Recent Orders */}
                  <TableCell className="py-4 px-4">
                    <div className="space-y-1">
                      {(() => {
                        // Filter completed orders (successful statuses)
                        const completedOrders =
                          customer.ordered_products.filter(
                            (product) =>
                              product.order_status === "confirmed" ||
                              product.order_status === "delivered" ||
                              product.order_status === "completed" ||
                              product.order_status ===
                                "hand_delivery_completed",
                          );

                        if (completedOrders.length === 0) {
                          return (
                            <div className="text-xs text-gray-500">
                              No completed orders
                            </div>
                          );
                        }

                        return (
                          <div className="space-y-1 max-h-20 overflow-y-auto">
                            {completedOrders?.map((product, index) => (
                              <div
                                key={index}
                                className="text-xs text-gray-700 leading-tight"
                                title={`${formatOrderDate(
                                  product.order_date,
                                )} - ${product.product_name} (Qty: ${
                                  product.quantity
                                })`}
                              >
                                <span className="text-blue-600 font-medium">
                                  {formatOrderDate(product.order_date)}
                                </span>
                                {" - "}
                                <span className="text-gray-800">
                                  {truncateText(product.product_name, 10)}
                                </span>
                              </div>
                            ))}
                          </div>
                        );
                      })()}
                    </div>
                  </TableCell>

                  {/* Status */}
                  <TableCell className="py-4 px-4">
                    <Badge
                      variant={
                        customer.status === "active" ? "default" : "secondary"
                      }
                      className={`text-xs ${
                        customer.status === "active"
                          ? "bg-green-100 text-green-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {customer.status.charAt(0).toUpperCase() +
                        customer.status.slice(1)}
                    </Badge>
                  </TableCell>

                  {/* Address */}
                  <TableCell className="py-4 px-4">
                    <div className="space-y-1">
                      {customer.customer_info.address && (
                        <div className="flex items-start gap-2">
                          <MapPin className="h-3 w-3 text-gray-400 mt-0.5 flex-shrink-0" />
                          <span className="text-sm text-gray-700">
                            {truncateText(
                              customer.customer_info.address || "",
                              30,
                            )}
                          </span>
                        </div>
                      )}
                      {customer.customer_info.district && (
                        <div className="text-xs text-gray-500 ml-5">
                          {customer.customer_info.district}
                        </div>
                      )}
                      {!customer.customer_info.address &&
                        !customer.customer_info.district && (
                          <div className="text-xs text-gray-400 italic">
                            No address provided
                          </div>
                        )}
                    </div>
                  </TableCell>

                  {/* Tags */}
                  <TableCell className="py-4 px-4">
                    <div className="min-w-32">
                      <Select
                        value={
                          customer.tags && customer.tags.length > 0
                            ? customer.tags[0]._id
                            : "no_tag"
                        }
                        onValueChange={(value) =>
                          handleTagUpdate(
                            customer.customer_id,
                            value === "no_tag" ? null : value,
                          )
                        }
                        disabled={isLoading[`tag-${customer.customer_id}`]}
                      >
                        <SelectTrigger className="w-full h-8 text-xs">
                          <SelectValue placeholder="Select tag" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="no_tag">No Tag</SelectItem>
                          {customerTags.map((tag) => (
                            <SelectItem key={tag._id} value={tag._id}>
                              {tag.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </TableCell>

                  {/* Notes */}
                  <TableCell className="py-4 px-4">
                    <div className="max-w-48">
                      {editingNotes === customer.customer_id ? (
                        <div className="flex gap-1">
                          <Input
                            value={notesInputs[customer.customer_id] || ""}
                            onChange={(e) =>
                              setNotesInputs((prev) => ({
                                ...prev,
                                [customer.customer_id]: e.target.value,
                              }))
                            }
                            className="h-8 text-xs"
                            placeholder="Add notes..."
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                handleNotesSave(customer.customer_id);
                              } else if (e.key === "Escape") {
                                handleNotesCancel(customer.customer_id);
                              }
                            }}
                            autoFocus
                          />
                          <Button
                            size="sm"
                            onClick={() =>
                              handleNotesSave(customer.customer_id)
                            }
                            className="h-8 w-8 p-0"
                            disabled={
                              isLoading[`notes-${customer.customer_id}`]
                            }
                          >
                            <Save className="h-3 w-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              handleNotesCancel(customer.customer_id)
                            }
                            className="h-8 w-8 p-0"
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      ) : (
                        <div
                          className="cursor-pointer hover:bg-gray-50 p-1 rounded min-h-8 flex items-center"
                          onClick={() =>
                            canEdit &&
                            handleNotesEdit(
                              customer.customer_id,
                              customer.notes || "",
                            )
                          }
                        >
                          {customer.notes ? (
                            <span className="text-sm text-gray-700">
                              {truncateText(customer.notes || "", 40)}
                            </span>
                          ) : (
                            <span className="text-xs text-gray-400 italic">
                              {canEdit ? "Click to add notes" : "No notes"}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </TableCell>

                  {/* Actions */}
                  <TableCell className="py-4 px-4">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {canEdit && (
                          <DropdownMenuItem
                            onClick={() => handleEdit(customer.customer_id)}
                          >
                            <Edit className="mr-2 h-4 w-4" />
                            Edit Customer
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem
                          onClick={() =>
                            handleViewOrders(customer.customer_info.phone)
                          }
                        >
                          <Eye className="mr-2 h-4 w-4" />
                          View Orders
                        </DropdownMenuItem>
                        {canDelete && (
                          <DropdownMenuItem
                            onClick={() => handleDelete(customer.customer_id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete Customer
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        <div className="border-t-2 border-gray-200 bg-gradient-to-r from-gray-50 to-gray-100 px-6 py-4">
          <Pagination
            pagination={pagination}
            currentPage={pagination.page}
            updateQuery={onPageChange}
          />
        </div>
      </CardContent>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog({ open, customerId: null })}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the
              customer and all associated data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700"
              disabled={isLoading[`delete-${deleteDialog.customerId}`]}
            >
              {isLoading[`delete-${deleteDialog.customerId}`]
                ? "Deleting..."
                : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
