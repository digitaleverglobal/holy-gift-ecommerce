"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  IFollowUp,
  IFollowUpFilters,
  IPaginationData,
} from "@/features/admin/followups/types";
import { FollowUpTable } from "@/features/admin/followups/components/FollowUpTable";
import { toast } from "sonner";

interface Props {
  initialFollowups: IFollowUp[];
  initialFilters: IFollowUpFilters;
  initialPagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
  };
  employees: { label: string; value: string }[];
  products: { label: string; value: string }[];
  tags: { label: string; value: string }[];
  isSuperAdmin: boolean;
}

export default function FollowUpsClient({
  initialFollowups,
  initialFilters,
  initialPagination,
  employees,
  products,
  tags,
  isSuperAdmin,
}: Props) {
  const [filters, setFilters] = useState<IFollowUpFilters>(initialFilters);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleFiltersChange = (newFilters: IFollowUpFilters) => {
    setFilters(newFilters);

    // Build URL search params
    const params = new URLSearchParams(searchParams);

    // Update all filter params
    Object.entries(newFilters).forEach(([key, value]) => {
      // Skip employee filter for non-superadmin
      if (key === "employee" && !isSuperAdmin) {
        return;
      }

      if (value && value !== "all" && value !== "") {
        params.set(key, String(value));
      } else {
        params.delete(key);
      }
    });

    // Navigate with new params (triggers server-side re-fetch)
    startTransition(() => {
      router.push(`/admin/followups?${params.toString()}`);
    });
  };

  const handleSendSMS = async (selectedIds: string[]) => {
    try {
      toast.info("Sending SMS...");

      // TODO: Implement SMS sending server action
      // const result = await sendFollowupSMS(selectedIds);
      // if (result.success) {
      //   toast.success("SMS sent successfully");
      //   router.refresh();
      // } else {
      //   toast.error(result.error || "Failed to send SMS");
      // }

      toast.warning("SMS sending not yet implemented");
    } catch (error) {
      console.error("Error sending SMS:", error);
      toast.error("Failed to send SMS");
    }
  };

  const handleTransfer = async (selectedIds: string[], employeeId: string) => {
    try {
      toast.info("Transferring follow-ups...");

      // TODO: Implement transfer server action
      // const result = await transferFollowups(selectedIds, employeeId);
      // if (result.success) {
      //   toast.success("Follow-ups transferred successfully");
      //   router.refresh();
      // } else {
      //   toast.error(result.error || "Failed to transfer follow-ups");
      // }

      toast.warning("Transfer functionality not yet implemented");
    } catch (error) {
      console.error("Error transferring:", error);
      toast.error("Failed to transfer follow-ups");
    }
  };

  const pagination: IPaginationData = {
    currentPage: initialPagination.currentPage,
    totalPages: initialPagination.totalPages,
    totalItems: initialPagination.totalItems,
    itemsPerPage: initialPagination.itemsPerPage,
  };

  return (
    <FollowUpTable
      followups={initialFollowups}
      filters={filters}
      pagination={pagination}
      onFiltersChange={handleFiltersChange}
      onSendSMS={handleSendSMS}
      onTransfer={handleTransfer}
      employees={employees}
      products={products}
      tags={tags}
      isSuperAdmin={isSuperAdmin}
    />
  );
}
