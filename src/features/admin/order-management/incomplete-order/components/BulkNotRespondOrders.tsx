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
import { UserX } from "lucide-react";

const BulkNotRespondOrders = ({
  table,
}: {
  table: Table<IIncompleteOrderDoc>;
}) => {
  const { selectedRows, setSelectedRows } = useIncompleteOrderFilterStore();
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const handleNotRespond = async () => {
    if (selectedRows.length === 0) {
      toast.error("Please select at least one order to mark as not responding.");
      return;
    }

    try {
      setLoading(true);

      const orderIds = selectedRows.map((order) => order._id?.toString()).filter(Boolean);

      const response = await api.patch(
        "/order-management/incomplete-order/bulk-not-respond",
        {
          ids: orderIds,
        }
      );

      toast.success(
        response.data?.message || `${selectedRows.length} order(s) marked as not responding successfully.`
      );
      setOpen(false);
      router.refresh();
      table.resetRowSelection();
      setSelectedRows([]);
    } catch (error: any) {
      console.error("Not respond error:", error);
      toast.error(
        error.response?.data?.error?.message || "Failed to mark orders as not responding."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button
          className="mt-4 bg-purple-600 hover:bg-purple-700"
          variant="default"
          disabled={selectedRows.length === 0}
        >
          <UserX className="mr-2 h-4 w-4" />
          Not Responding Selected
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Mark as Not Responding</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to mark {selectedRows.length} selected order(s) as not responding?
            This action can be reversed later.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
          <Button
            onClick={async () => {
              await handleNotRespond();
            }}
            disabled={loading}
            className="bg-purple-600 hover:bg-purple-700 flex items-center gap-2"
          >
            {loading && (
              <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            )}
            {loading ? "Processing..." : "Yes, Mark Not Responding"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default BulkNotRespondOrders;
