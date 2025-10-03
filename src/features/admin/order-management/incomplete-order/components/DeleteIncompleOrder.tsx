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
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

const DeleteSelectedOrders = ({
  table,
}: {
  table: Table<IIncompleteOrderDoc>;
}) => {
  const { selectedRows, setSelectedRows } = useIncompleteOrderFilterStore();
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const handleDelete = async () => {
    if (selectedRows.length === 0) {
      toast.error("Please select at least one order to delete.");
      return;
    }

    try {
      setLoading(true);
      const response = await api.post(
        "/order-management/incomplete-order/delete-incomplete-orders",
        {
          orderIds: selectedRows.map((row) => row._id),
        }
      );

      toast.success(
        response.data?.data?.message || "Orders deleted successfully."
      );
      router.refresh();
      table.resetRowSelection();
      setSelectedRows([]);
    } catch (error: any) {
      console.error("Delete error:", error);
      toast.error(
        error.response?.data?.error?.message || "Failed to delete orders."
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
          Delete Selected
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Confirm Deletion</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. These orders will be permanently
            removed from the database.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
          <Button
            onClick={async () => {
              await handleDelete();
              setOpen(false); // close only after success
            }}
            disabled={loading}
            className="flex items-center gap-2"
          >
            {loading && (
              <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            )}
            {loading ? "Deleting..." : "Yes, Delete"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default DeleteSelectedOrders;
