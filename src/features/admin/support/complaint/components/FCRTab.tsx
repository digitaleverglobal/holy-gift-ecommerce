"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Clock, MessageSquare, Plus, TrendingUp, RefreshCw } from "lucide-react";
import { FCRTicketsTable } from "./FCRTicketsTable";
import { FCRQuickResolveDialog } from "./FCRQuickResolveDialog";
import { CreateFCRDialog } from "./CreateFCRDialog";
import type { ComplaintFilters as ComplaintFiltersType, FCRTicket } from "../types/complaint.types";
import { getFCRTickets, getFCRStatistics, convertToComplaint } from "../lib/api/complaintApi";
import { toast } from "sonner";

interface FCRTabProps {
  initialParams?: ComplaintFiltersType;
}

export function FCRTab({ initialParams }: FCRTabProps) {
  const [data, setData] = useState<FCRTicket[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(initialParams?.page || 1);
  const [pagination, setPagination] = useState({ page: 1, limit: initialParams?.limit || 10, total: 0, totalPages: 0 });
  const [summaryStats, setSummaryStats] = useState({ total_fcr: 0, pending_fcr: 0, resolved_fcr: 0, converted_to_complaint: 0 });
  const [quickResolveTicket, setQuickResolveTicket] = useState<FCRTicket | null>(null);
  const [convertTicket, setConvertTicket] = useState<FCRTicket | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);

  // Load FCR tickets on mount
  useEffect(() => {
    loadFCRTickets();
  }, [page]);

  const loadFCRTickets = async () => {
    setIsLoading(true);
    try {
      const [response, statistics] = await Promise.all([getFCRTickets({
        ticket_type: "fcr",
        page,
        limit: initialParams?.limit || 10,
        sort: initialParams?.sort,
        order: initialParams?.order,
        status: initialParams?.status,
        priority: initialParams?.priority,
      }), getFCRStatistics("all_time")]) as any;

      // Handle various response structures by checking all possible paths
      // IMPORTANT: Check deeper paths before shallow ones to avoid returning objects instead of arrays
      const tickets = response?.data?.fcr_tickets || response?.data?.complaints || response?.fcr_tickets || response?.data || [];

      // Ensure we have an array
      const ticketsArray = Array.isArray(tickets) ? tickets : [];

      setData(ticketsArray);
      setPagination(response?.data?.pagination || response?.pagination || pagination);
      const summary = statistics?.summary;
      if (summary) {
        setSummaryStats({
          total_fcr: summary.total_fcr_tickets || 0,
          pending_fcr: summary.pending_fcr || 0,
          resolved_fcr: summary.resolved_fcr || 0,
          converted_to_complaint: summary.converted_to_complaint || 0,
        });
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load FCR tickets");
      setData([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickResolve = (ticket: FCRTicket) => {
    if (ticket.status !== "pending" && ticket.status !== "inprogress") {
      toast.error("Only pending or in-progress tickets can be quick-resolved");
      return;
    }
    setQuickResolveTicket(ticket);
  };

  const handleConvertToComplaint = (ticket: FCRTicket) => {
    if (ticket.ticket_type !== "fcr") {
      toast.error("Only FCR tickets can be converted to complaints");
      return;
    }
    setConvertTicket(ticket);
  };

  const handleRefresh = () => {
    loadFCRTickets();
    toast.success("FCR tickets refreshed");
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-2" />
          <p className="text-muted-foreground">Loading FCR tickets...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="border-2 border-blue-200 rounded-lg p-4 bg-blue-50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total FCR</p>
              <p className="text-2xl font-bold">{summaryStats.total_fcr}</p>
            </div>
            <MessageSquare className="h-8 w-8 text-blue-600" />
          </div>
        </div>
        <div className="border-2 border-yellow-200 rounded-lg p-4 bg-yellow-50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Pending</p>
              <p className="text-2xl font-bold">{summaryStats.pending_fcr}</p>
            </div>
            <Clock className="h-8 w-8 text-yellow-600" />
          </div>
        </div>
        <div className="border-2 border-green-200 rounded-lg p-4 bg-green-50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Resolved</p>
              <p className="text-2xl font-bold">{summaryStats.resolved_fcr}</p>
            </div>
            <CheckCircle className="h-8 w-8 text-green-600" />
          </div>
        </div>
        <div className="border-2 border-purple-200 rounded-lg p-4 bg-purple-50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Converted</p>
              <p className="text-2xl font-bold">{summaryStats.converted_to_complaint}</p>
            </div>
            <TrendingUp className="h-8 w-8 text-purple-600" />
          </div>
        </div>
      </div>

      {/* Actions Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h3 className="text-lg font-semibold">FCR Tickets</h3>
          <Badge variant="outline" className="text-sm">
            First Call Resolution
          </Badge>
        </div>
        <Button onClick={() => setShowCreateDialog(true)} className="w-full sm:w-auto">
          <Plus className="h-4 w-4 mr-2" />
          New FCR Ticket
        </Button>
      </div>

      {/* FCR Tickets Table */}
      <FCRTicketsTable
        data={data}
        onQuickResolve={handleQuickResolve}
        onConvertToComplaint={handleConvertToComplaint}
        onRefresh={handleRefresh}
        pagination={pagination}
        onPageChange={setPage}
      />

      {/* Quick Resolve Dialog */}
      {quickResolveTicket && (
        <FCRQuickResolveDialog
          ticket={quickResolveTicket}
          open={!!quickResolveTicket}
          onOpenChange={(open) => !open && setQuickResolveTicket(null)}
          onSuccess={() => {
            setQuickResolveTicket(null);
            handleRefresh();
          }}
        />
      )}

      {/* Convert to Complaint Dialog */}
      {convertTicket && (
        <ConvertToComplaintDialog
          ticket={convertTicket}
          open={!!convertTicket}
          onOpenChange={(open) => !open && setConvertTicket(null)}
          onSuccess={() => {
            setConvertTicket(null);
            handleRefresh();
          }}
        />
      )}

      {/* Create FCR Dialog */}
      {showCreateDialog && (
        <CreateFCRDialog
          open={showCreateDialog}
          onOpenChange={setShowCreateDialog}
          onSuccess={() => {
            setShowCreateDialog(false);
            handleRefresh();
          }}
        />
      )}
    </div>
  );
}

// Convert to Complaint Dialog Component
function ConvertToComplaintDialog({
  ticket,
  open,
  onOpenChange,
  onSuccess,
}: {
  ticket: FCRTicket | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reason, setReason] = useState("");

  const handleConvert = async () => {
    if (!ticket) return;

    if (!reason.trim()) {
      toast.error("Please provide a reason for conversion");
      return;
    }

    setIsSubmitting(true);
    try {
      await convertToComplaint(ticket.id, reason.trim());
      toast.success("FCR ticket converted to complaint successfully");
      setReason("");
      onSuccess?.();
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to convert to complaint");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`fixed inset-0 z-50 ${open ? "flex" : "hidden"} items-center justify-center bg-black/50`}>
      <div className="mx-3 max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto rounded-lg bg-white p-4 sm:mx-4 sm:p-6">
        <h3 className="text-lg font-semibold mb-2">Convert FCR to Complaint</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Convert FCR ticket #{ticket?.ticket_number} to a complaint for further investigation.
        </p>

        <div className="mb-4">
          <label htmlFor="reason" className="block text-sm font-medium mb-1">
            Reason for Conversion *
          </label>
          <textarea
            id="reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Explain why this FCR ticket needs to be converted to a complaint..."
            className="w-full border rounded-md p-2 text-sm min-h-[80px] resize-vertical"
            disabled={isSubmitting}
          />
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button onClick={handleConvert} disabled={isSubmitting}>
            {isSubmitting ? "Converting..." : "Convert to Complaint"}
          </Button>
        </div>
      </div>
    </div>
  );
}
