"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ComplaintSummary } from "./ComplaintSummary";
import { ComplaintFilters } from "./ComplaintFilters";
import { ComplaintDataTable } from "./ComplaintDataTable";
import { CreateComplaintDialog } from "./CreateComplaintDialog";
import { Plus } from "lucide-react";
import type {
  Complaint,
  ComplaintListResponse,
  ComplaintFilters as ComplaintFiltersType,
  ComplaintTeam,
} from "../types/complaint.types";
import { getComplaints, getComplaintTeams, createComplaint } from "../lib/api/complaintApi";
import { toast } from "sonner";

interface ComplaintTicketsTabProps {
  initialParams?: ComplaintFiltersType;
}

export function ComplaintTicketsTab({
  initialParams,
}: ComplaintTicketsTabProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [data, setData] = useState<Complaint[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 0 });
  const [teams, setTeams] = useState<ComplaintTeam[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);

  // Get initial filters from URL or props
  const [filters, setFilters] = useState<ComplaintFiltersType>({
    search: (searchParams.get("search") as string) || "",
    status: (searchParams.get("status") as any) || undefined,
    priority: (searchParams.get("priority") as any) || undefined,
    sla_priority: (searchParams.get("sla_priority") as any) || undefined,
    team: (searchParams.get("team") as string) || undefined,
    escalation_level: searchParams.get("escalation_level")
      ? parseInt(searchParams.get("escalation_level")!)
      : undefined,
    sla_breached: searchParams.get("sla_breached")
      ? searchParams.get("sla_breached") === "true"
      : undefined,
    page: Number(searchParams.get("page")) || 1,
    limit: Number(searchParams.get("limit")) || 10,
    sort: (searchParams.get("sort") as string) || "created_at",
    order: (searchParams.get("order") as "asc" | "desc") || "desc",
    ticket_type: "complaint",
  });

  // Load teams on mount
  useEffect(() => {
    loadTeams();
  }, []);

  // Load complaints on mount and when filters change
  useEffect(() => {
    loadComplaints();
  }, []);

  const loadTeams = async () => {
    try {
      const data = await getComplaintTeams();
      setTeams(data);
    } catch (error) {
      console.error("Failed to load teams:", error);
    }
  };

  // Load complaints with filters
  const loadComplaints = async (newFilters?: ComplaintFiltersType) => {
    setIsLoading(true);
    try {
      const response = await getComplaints(newFilters || filters) as any;
      // Handle various response structures by checking all possible paths
      // IMPORTANT: Check deeper paths before shallow ones to avoid returning objects instead of arrays
      const complaints = response?.data?.complaints || response?.complaints || response?.data?.data || response?.data || [];

      // Ensure we have an array
      const complaintsArray = Array.isArray(complaints) ? complaints : [];

      // Handle pagination structure
      const paginationData = response?.data?.pagination || response?.pagination || { page: 1, limit: 10, total: 0, totalPages: 0 };

      setData(complaintsArray);
      setPagination(paginationData);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load complaints");
      // Set empty state on error
      setData([]);
      setPagination({ page: 1, limit: 10, total: 0, totalPages: 0 });
    } finally {
      setIsLoading(false);
    }
  };

  // Update URL when filters change
  const updateURL = (newFilters: ComplaintFiltersType) => {
    const params = new URLSearchParams();

    if (newFilters.search) params.set("search", newFilters.search);
    if (newFilters.status) params.set("status", newFilters.status);
    if (newFilters.priority) params.set("priority", newFilters.priority);
    if (newFilters.sla_priority) params.set("sla_priority", newFilters.sla_priority);
    if (newFilters.team) params.set("team", newFilters.team);
    if (newFilters.escalation_level !== undefined)
      params.set("escalation_level", newFilters.escalation_level.toString());
    if (newFilters.sla_breached !== undefined)
      params.set("sla_breached", newFilters.sla_breached.toString());
    if (newFilters.page && newFilters.page > 1)
      params.set("page", newFilters.page.toString());
    if (newFilters.limit && newFilters.limit !== 10)
      params.set("limit", newFilters.limit.toString());
    if (newFilters.sort) params.set("sort", newFilters.sort);
    if (newFilters.order) params.set("order", newFilters.order);

    router.push(`?${params.toString()}`, { scroll: false });
  };

  // Handle filter changes
  const handleFiltersChange = (newFilters: ComplaintFiltersType) => {
    setFilters(newFilters);
    updateURL(newFilters);
    loadComplaints(newFilters);
  };

  // Handle pagination
  const handlePageChange = (page: number) => {
    const newFilters = { ...filters, page };
    handleFiltersChange(newFilters);
  };

  // Handle sorting
  const handleSortChange = (sort: string, order: "asc" | "desc") => {
    const newFilters = { ...filters, sort, order };
    handleFiltersChange(newFilters);
  };

  // Handle create complaint
  const handleCreateComplaint = async (complaintData: any) => {
    setIsCreating(true);
    try {
      await createComplaint(complaintData);
      toast.success("Complaint created successfully");
      setShowCreateDialog(false);
      loadComplaints(filters);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create complaint");
    } finally {
      setIsCreating(false);
    }
  };

  // Calculate summary stats from current data
  const summaryStats = {
    total_complaints: pagination.total,
    open_complaints: data.filter((t) => t.status === "pending").length,
    inprogress_complaints: data.filter((t) => t.status === "inprogress").length,
    resolved_complaints: data.filter((t) => t.status === "resolved").length,
    closed_complaints: data.filter((t) => t.status === "closed").length,
    escalated_complaints: data.filter((t) => t.escalation_level && t.escalation_level > 0).length,
    sla_breached: data.filter((t) => t.sla_breach_at).length,
    sla_warnings: data.filter(
      (t) => t.sla_warning_level && t.sla_warning_level > 0 && !t.sla_breach_at
    ).length,
    fcr_converted_to_complaint: data.filter((t) => t.ticket_type === "complaint").length,
  };

  return (
    <div className="space-y-4 sm:space-y-6 overflow-x-hidden">
      {/* Summary Cards */}
      <div className="w-full overflow-x-hidden">
        <ComplaintSummary {...summaryStats} />
      </div>

      {/* Actions Bar */}
      <div className="flex justify-end">
        <Button onClick={() => setShowCreateDialog(true)} className="whitespace-nowrap">
          <Plus className="h-4 w-4 mr-2" />
          New Complaint
        </Button>
      </div>

      {/* Filters */}
      <ComplaintFilters
        filters={filters}
        onFiltersChange={handleFiltersChange}
        teams={teams}
      />

      {/* Data Table */}
      <ComplaintDataTable
        data={data}
        teams={teams}
        onRefresh={() => loadComplaints(filters)}
        pagination={pagination}
        onPageChange={handlePageChange}
      />

      {/* Create Dialog */}
      {showCreateDialog && (
        <CreateComplaintDialog
          open={showCreateDialog}
          onOpenChange={setShowCreateDialog}
          onSuccess={() => {
            setShowCreateDialog(false);
            loadComplaints(filters);
          }}
        />
      )}
    </div>
  );
}
