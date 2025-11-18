"use client";

import React, { useState } from "react";
import { Table } from "@tanstack/react-table";
import { useIncompleteOrderFilterStore } from "../utils/incomplete-filter-store";
import { IIncompleteOrderDoc } from "../utils/interface";
import api from "@/lib/api";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { XCircle } from "lucide-react";

const BulkCancelOrders = ({ table }: { table: Table<IIncompleteOrderDoc> }) => {
  const { selectedRows, setSelectedRows } = useIncompleteOrderFilterStore();
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const handleCancel = async () => {
    if (selectedRows.length === 0) {
      toast.error("Please select at least one order to cancel.");
      return;
    }

    try {
      setLoading(true);
      const response = await api.post(
        "/order-management/incomplete-order/bulk-cancel",
        {
          orderIds: selectedRows.map((row) => row._id),
          status: "delete",
        }
      );

      toast.success(
        response.data?.data?.message || "Orders cancelled successfully."
      );
      router.refresh();
      table.resetRowSelection();
      setSelectedRows([]);
    } catch (error: any) {
      console.error("Cancel error:", error);
      toast.error(
        error.response?.data?.error?.message || "Failed to cancel orders."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button
          className="mt-4"
          variant="destructive"
          disabled={selectedRows.length === 0}
        >
          <XCircle className="mr-2 h-4 w-4" />
          Cancel Selected
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Cancel Orders</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to cancel {selectedRows.length} selected
            order(s)? This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
          <Button
            onClick={async () => {
              await handleCancel();
              setOpen(false);
            }}
            disabled={loading}
            variant="destructive"
            className="flex items-center gap-2"
          >
            {loading && (
              <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            )}
            {loading ? "Cancelling..." : "Yes, Cancel"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default BulkCancelOrders;
