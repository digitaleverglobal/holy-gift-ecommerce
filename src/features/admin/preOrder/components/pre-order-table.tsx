"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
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
import { Switch } from "@/components/ui/switch";
import { Card } from "@/components/ui/card";
import {
  MoreHorizontal,
  Edit,
  Trash2,
  CheckCircle,
  Star,
  Phone,
  MessageCircle,
  Package,
  Clock,
  Target,
  Loader2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { format } from "date-fns";
import type { PreOrder } from "../types/preOrder.types";
import { deletePreOrder, updatePreOrder } from "../lib/api/preOrderClient";

interface PreOrderTableProps {
  preOrders: PreOrder[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  onPageChange: (key: string, value: string | null | undefined) => void;
  onRefresh: () => void;
}

const getStatusBadge = (status: string) => {
  const variants: Record<
    string,
    "default" | "secondary" | "destructive" | "outline"
  > = {
    pending: "outline",
    contacted: "secondary",
    closed: "default",
    lost: "destructive",
  };

  const colors: Record<string, string> = {
    pending: "text-yellow-700 bg-yellow-50 border-yellow-200",
    contacted: "text-blue-700 bg-blue-50 border-blue-200",
    closed: "text-green-700 bg-green-50 border-green-200",
    lost: "text-red-700 bg-red-50 border-red-200",
  };

  return (
    <Badge variant={variants[status] || "outline"} className={colors[status]}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </Badge>
  );
};

export function PreOrderTable({
  preOrders,
  pagination,
  onPageChange,
  onRefresh,
}: PreOrderTableProps) {
  const router = useRouter();
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    preOrderId: string | null;
  }>({ open: false, preOrderId: null });
  const [isLoading, setIsLoading] = useState<Record<string, boolean>>({});

  const handleStarToggle = async (preOrderId: string, isStarLead: boolean) => {
    try {
      setIsLoading((prev) => ({ ...prev, [preOrderId]: true }));
      await updatePreOrder(preOrderId, { is_star_lead: !isStarLead });
      toast.success(
        `Pre-order ${!isStarLead ? "marked as" : "removed from"} star lead`
      );
      onRefresh();
    } catch (error) {
      toast.error("Failed to update star status");
      console.error(error);
    } finally {
      setIsLoading((prev) => ({ ...prev, [preOrderId]: false }));
    }
  };

  const handleStatusChange = async (preOrderId: string, newStatus: string) => {
    try {
      setIsLoading((prev) => ({ ...prev, [preOrderId]: true }));
      await updatePreOrder(preOrderId, {
        followup_status: newStatus as
          | "pending"
          | "contacted"
          | "closed"
          | "lost",
      });
      toast.success("Status updated successfully");
      onRefresh();
    } catch (error) {
      toast.error("Failed to update status");
      console.error(error);
    } finally {
      setIsLoading((prev) => ({ ...prev, [preOrderId]: false }));
    }
  };

  const handleEdit = (preOrderId: string) => {
    router.push(`/admin/pre-orders/${preOrderId}/edit`);
  };

  const handleConfirmOrder = (preOrderId: string) => {
    router.push(`/admin/pre-orders/${preOrderId}/confirm`);
  };

  const handleDelete = (preOrderId: string) => {
    setDeleteDialog({ open: true, preOrderId });
  };

  const confirmDelete = async () => {
    if (!deleteDialog.preOrderId) return;

    try {
      setIsLoading((prev) => ({ ...prev, [deleteDialog.preOrderId!]: true }));
      await deletePreOrder(deleteDialog.preOrderId);
      toast.success("Pre-order deleted successfully");
      onRefresh();
      setDeleteDialog({ open: false, preOrderId: null });
    } catch (error) {
      toast.error("Failed to delete pre-order");
      console.error(error);
    } finally {
      setIsLoading((prev) => ({ ...prev, [deleteDialog.preOrderId!]: false }));
    }
  };

  const handleCall = (phone: string) => {
    window.open(`tel:${phone}`, "_self");
  };

  const handleWhatsApp = (phone: string) => {
    const cleanPhone = phone.replace(/\D/g, "");
    window.open(`https://wa.me/${cleanPhone}`, "_blank");
  };

  if (preOrders.length === 0) {
    return (
      <Card className="p-12">
        <div className="text-center">
          <div className="mx-auto w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
            <Package className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">
            No pre-orders found
          </h3>
          <p className="text-muted-foreground mb-4 max-w-sm mx-auto">
            No pre-orders match your current filters. Try adjusting your search
            criteria or create a new pre-order.
          </p>
          <Button
            onClick={() => (window.location.href = "/admin/pre-orders/create")}
          >
            <Package className="h-4 w-4 mr-2" />
            Create Pre-Order
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="font-semibold">Date Created</TableHead>
              <TableHead className="font-semibold">Next Followup</TableHead>
              <TableHead className="font-semibold">Customer Info</TableHead>
              <TableHead className="font-semibold">Order ID</TableHead>
              <TableHead className="font-semibold">Star Lead</TableHead>
              <TableHead className="font-semibold">Orders</TableHead>
              <TableHead className="font-semibold">Status</TableHead>
              <TableHead className="font-semibold">Location</TableHead>
              <TableHead className="font-semibold">Notes</TableHead>
              <TableHead className="font-semibold text-center">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {preOrders.map((preOrder) => (
              <TableRow
                key={preOrder._id}
                className="hover:bg-muted/30 transition-colors"
              >
                <TableCell className="py-4">
                  <div className="flex items-center gap-2">
                    {/* <Calendar className="h-4 w-4 text-muted-foreground" /> */}
                    <div>
                      <div className="font-medium text-sm">
                        {format(new Date(preOrder.createdAt), "MMM dd, yyyy")}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {format(new Date(preOrder.createdAt), "HH:mm")}
                      </div>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="py-4">
                  {preOrder.followup_date ? (
                    <div className="flex items-center gap-2">
                      {/* <Clock className="h-4 w-4 text-orange-500" /> */}
                      <div>
                        <div className="text-sm font-medium">
                          {format(
                            new Date(preOrder.followup_date),
                            "MMM dd, yyyy"
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Scheduled
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">
                        Not scheduled
                      </span>
                    </div>
                  )}
                </TableCell>
                <TableCell className="py-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      {/* <User className="h-4 w-4 text-muted-foreground" /> */}
                      <span className="font-medium text-sm">
                        {preOrder.customer.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      {/* <Phone className="h-3 w-3 text-muted-foreground" /> */}
                      <span className="text-sm">{preOrder.customer.phone}</span>
                      <div className="flex gap-1 ml-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCall(preOrder.customer.phone)}
                          className="h-6 w-6 p-0 hover:bg-green-100 hover:text-green-600"
                          title="Call"
                        >
                          <Phone className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            handleWhatsApp(preOrder.customer.phone)
                          }
                          className="h-6 w-6 p-0 hover:bg-green-100 hover:text-green-600"
                          title="WhatsApp"
                        >
                          <MessageCircle className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                    {preOrder.customer.alternative_phone && (
                      <div className="flex items-center gap-2">
                        {/* <Phone className="h-3 w-3 text-muted-foreground" /> */}
                        <span className="text-xs text-muted-foreground">
                          {preOrder.customer.alternative_phone}
                        </span>
                      </div>
                    )}
                  </div>
                </TableCell>
                <TableCell className="py-4">
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4 text-muted-foreground" />
                    <div className="font-mono text-sm bg-muted px-2 py-1 rounded">
                      {preOrder.invoice_id}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="py-4">
                  <div className="flex flex-col items-center gap-3">
                    <Switch
                      checked={preOrder.is_star_lead}
                      onCheckedChange={() =>
                        handleStarToggle(preOrder._id, preOrder.is_star_lead)
                      }
                      disabled={!!isLoading[preOrder._id]}
                    />
                    <div className="flex items-center gap-1">
                      <Star
                        className={`h-4 w-4 ${
                          preOrder.is_star_lead
                            ? "text-yellow-500 fill-yellow-500"
                            : "text-muted-foreground"
                        }`}
                      />
                      <span className="text-xs text-muted-foreground">
                        {preOrder.is_star_lead ? "Star" : "Regular"}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="py-4">
                  <div className="text-center space-y-1">
                    <div className="flex items-center justify-center gap-1">
                      <Target className="h-3 w-3 text-muted-foreground" />
                      <span className="font-medium text-sm">
                        {preOrder.customer.total_order || 0}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {preOrder.customer.total_completed_order || 0} completed
                    </div>
                  </div>
                </TableCell>
                <TableCell className="py-4">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm" className="h-auto p-0">
                        {getStatusBadge(preOrder.followup_status)}
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="center">
                      <DropdownMenuItem
                        onClick={() =>
                          handleStatusChange(preOrder._id, "pending")
                        }
                        className="flex items-center gap-2"
                      >
                        <div className="w-2 h-2 rounded-full bg-yellow-500"></div>
                        Pending
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() =>
                          handleStatusChange(preOrder._id, "contacted")
                        }
                        className="flex items-center gap-2"
                      >
                        <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                        Contacted
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() =>
                          handleStatusChange(preOrder._id, "closed")
                        }
                        className="flex items-center gap-2"
                      >
                        <div className="w-2 h-2 rounded-full bg-green-500"></div>
                        Closed
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => handleStatusChange(preOrder._id, "lost")}
                        className="flex items-center gap-2"
                      >
                        <div className="w-2 h-2 rounded-full bg-red-500"></div>
                        Lost
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
                <TableCell className="py-4">
                  <div className="max-w-[200px]">
                    <div className="flex items-start gap-2">
                      {/* <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" /> */}
                      <div>
                        <div className="text-sm font-medium mb-1">
                          {preOrder.customer.district}
                        </div>
                        <div
                          className="text-xs text-muted-foreground line-clamp-2"
                          title={preOrder.customer.address}
                        >
                          {preOrder.customer.address}
                        </div>
                      </div>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="py-4">
                  <div className="max-w-[200px]">
                    {preOrder.followup_notes ? (
                      <div className="space-y-1">
                        <p
                          className="text-sm line-clamp-2 leading-relaxed"
                          title={preOrder.followup_notes}
                        >
                          {preOrder.followup_notes}
                        </p>
                        {preOrder.assigned_to && (
                          <div className="text-xs text-muted-foreground">
                            by {preOrder.assigned_to.name}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-sm text-muted-foreground italic">
                        No notes
                        {preOrder.assigned_to && (
                          <div className="text-xs mt-1">
                            Assigned: {preOrder.assigned_to.name}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </TableCell>
                <TableCell className="py-4">
                  <div className="flex justify-center">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 hover:bg-muted"
                          disabled={!!isLoading[preOrder._id]}
                        >
                          {isLoading[preOrder._id] ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <MoreHorizontal className="h-4 w-4" />
                          )}
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem
                          onClick={() => handleConfirmOrder(preOrder._id)}
                          className="flex items-center gap-2"
                        >
                          <CheckCircle className="h-4 w-4 text-green-600" />
                          Confirm Order
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => handleEdit(preOrder._id)}
                          className="flex items-center gap-2"
                        >
                          <Edit className="h-4 w-4 text-blue-600" />
                          Edit Pre-order
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => handleDelete(preOrder._id)}
                          className="flex items-center gap-2 text-red-600 focus:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {/* Pagination */}
      <Card className="px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            Showing{" "}
            <span className="font-medium text-foreground">
              {(pagination.page - 1) * pagination.limit + 1}
            </span>{" "}
            to{" "}
            <span className="font-medium text-foreground">
              {Math.min(pagination.page * pagination.limit, pagination.total)}
            </span>{" "}
            of{" "}
            <span className="font-medium text-foreground">
              {pagination.total}
            </span>{" "}
            results
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                onPageChange("page", (pagination.page - 1).toString())
              }
              disabled={!pagination.hasPrev}
              className="gap-2"
            >
              Previous
            </Button>
            <div className="flex items-center gap-1">
              <span className="text-sm text-muted-foreground">Page</span>
              <div className="bg-muted px-3 py-1 rounded text-sm font-medium">
                {pagination.page}
              </div>
              <span className="text-sm text-muted-foreground">
                of {pagination.totalPages}
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                onPageChange("page", (pagination.page + 1).toString())
              }
              disabled={!pagination.hasNext}
              className="gap-2"
            >
              Next
            </Button>
          </div>
        </div>
      </Card>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog({ open, preOrderId: null })}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the
              pre-order and all associated data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-red-600">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
