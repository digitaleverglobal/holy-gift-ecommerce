import { Button } from "@/components/ui/button";
import React, { useState } from "react";
import api from "@/lib/api";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Table } from "@tanstack/react-table";
import { useIncompleteOrderFilterStore } from "../utils/incomplete-filter-store";
import { IIncompleteOrderDoc } from "../utils/interface";

const AssignEmployee = ({
  selectedEmployeeId,
  table,
}: {
  selectedEmployeeId: string | null;
  table: Table<IIncompleteOrderDoc>;
}) => {
  const { selectedRows, setSelectedRows } = useIncompleteOrderFilterStore();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleTransfer = async () => {
    if (!selectedEmployeeId || selectedRows.length === 0) {
      toast.error("Please select an employee to assign.");
      return;
    }
    try {
      setLoading(true);
      const response = await api.post(
        "/order-management/incomplete-order/assign-incomplete-order",
        {
          employeeId: selectedEmployeeId,
          orders: selectedRows.map((row) => row._id),
        }
      );
      toast.success(response.data?.data.message);
      router.refresh();
      table.resetRowSelection();
      setSelectedRows([]);
    } catch (error: any) {
      console.error("Error transferring orders:", error);
      toast.error(
        error.response?.data?.error?.message || "Failed to transfer orders"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      className="mt-4 flex items-center gap-2"
      onClick={handleTransfer}
      disabled={loading || !selectedEmployeeId || selectedRows.length === 0}
    >
      {loading && (
        <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
      )}
      {loading ? "Transferring..." : "Transfer"}
    </Button>
  );
};

export default AssignEmployee;
