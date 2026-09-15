"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  MessageSquareWarning,
} from "lucide-react";
import { getCustomerComplaintHistory } from "@/features/admin/support/complaint/lib/api/complaintApi";
import {
  getComplaintStatusColor,
  getComplaintPriorityColor,
  getComplaintSLAPriorityColor,
  COMPLAINT_STATUS_LABELS,
} from "@/features/admin/support/complaint/lib/complaintBadgeStyles";
import type {
  CustomerComplaintHistory,
  CustomerHistoryTicket,
} from "@/features/admin/support/complaint/types/complaint.types";
import { formatDate } from "../utils/orderDetailsUtil";

interface ICustomerComplaintHistorySectionProps {
  /** Phone number of the customer who placed this order — the key complaints are stored under. */
  customerPhone?: string;
  customerName?: string;
  /** Invoice ID of the order being viewed, used to flag complaints raised against it. */
  currentOrderInvoiceId?: string;
  /** Bump to re-fetch, e.g. after a complaint is created from this page. */
  refreshToken?: number;
}

/**
 * Complaint/ticket history for the customer on this order — every ticket they
 * have ever raised, not just ones against the current order. Collapsed by
 * default; the count stays visible in the header either way.
 */
export function CustomerComplaintHistorySection({
  customerPhone,
  customerName,
  currentOrderInvoiceId,
  refreshToken = 0,
}: ICustomerComplaintHistorySectionProps) {
  const router = useRouter();
  const [isCollapsed, setIsCollapsed] = useState(true);
  const [history, setHistory] = useState<CustomerComplaintHistory | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const phone = customerPhone?.trim();

  const loadHistory = useCallback(async () => {
    if (!phone) return;

    setIsLoading(true);
    setError(null);
    try {
      const data = await getCustomerComplaintHistory(phone);
      setHistory(data);
    } catch (err) {
      // Never let this bring down the rest of the order details page.
      console.error("Failed to load customer complaint history:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load customer complaint history",
      );
      setHistory(null);
    } finally {
      setIsLoading(false);
    }
  }, [phone]);

  // Fetched once on mount (and on refresh) rather than on expand, so the count
  // is accurate while the section is still collapsed.
  useEffect(() => {
    void loadHistory();
  }, [loadHistory, refreshToken]);

  // Reveal the list after a complaint is created from this page so the new
  // ticket is visible straight away. A plain page load stays collapsed.
  useEffect(() => {
    if (refreshToken > 0) setIsCollapsed(false);
  }, [refreshToken]);

  const tickets = history?.tickets.all ?? [];
  const complaintCount = tickets.length;

  const openTicket = (ticket: CustomerHistoryTicket) => {
    // The complaint system has no standalone details route — the existing
    // deep-link convention is the complaints page filtered by ticket number.
    const tab = ticket.ticket_type === "fcr" ? "fcr" : "complaints";
    router.push(
      `/admin/complaints?tab=${tab}&search=${encodeURIComponent(ticket.ticket_number)}`,
    );
  };

  const renderBody = () => {
    if (!phone) {
      return (
        <p className="text-sm text-gray-500">
          This order has no customer phone number, so complaint history cannot
          be loaded.
        </p>
      );
    }

    if (isLoading && !history) {
      return (
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading complaint history...
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2 text-sm text-red-700">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadHistory()}
            disabled={isLoading}
          >
            {isLoading ? "Retrying..." : "Retry"}
          </Button>
        </div>
      );
    }

    if (complaintCount === 0) {
      return (
        <p className="text-sm text-gray-500">
          No previous complaints found for this customer.
        </p>
      );
    }

    return (
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ticket</TableHead>
              <TableHead>Complaint</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Order</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead>Assigned</TableHead>
              <TableHead>Created</TableHead>
              <TableHead>Last Updated</TableHead>
              <TableHead className="w-8" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {tickets.map((ticket) => {
              const isCurrentOrder =
                Boolean(currentOrderInvoiceId) &&
                ticket.order_invoice_id === currentOrderInvoiceId;
              const isClosedOut =
                ticket.status === "resolved" || ticket.status === "closed";

              return (
                <TableRow
                  key={ticket.id}
                  onClick={() => openTicket(ticket)}
                  className="cursor-pointer"
                >
                  <TableCell className="align-top">
                    <div className="font-medium">{ticket.ticket_number}</div>
                    <Badge
                      variant="outline"
                      className="mt-1 text-[10px] uppercase"
                    >
                      {ticket.ticket_type}
                    </Badge>
                  </TableCell>

                  <TableCell className="align-top">
                    <div className="max-w-[260px]">
                      <div className="font-medium text-gray-900">
                        {ticket.title}
                      </div>
                      {ticket.description && (
                        <p className="mt-0.5 line-clamp-2 text-xs text-gray-500">
                          {ticket.description}
                        </p>
                      )}
                      {ticket.escalation_level ? (
                        <Badge className="mt-1 border-purple-200 bg-purple-100 text-[10px] text-purple-800">
                          Escalated L{ticket.escalation_level}
                        </Badge>
                      ) : null}
                    </div>
                  </TableCell>

                  <TableCell className="align-top text-sm text-gray-600">
                    {ticket.support_category?.category_name || "—"}
                  </TableCell>

                  <TableCell className="align-top text-sm">
                    {ticket.order_invoice_id ? (
                      <span
                        className={
                          isCurrentOrder
                            ? "font-medium text-primary"
                            : "text-gray-600"
                        }
                      >
                        {ticket.order_invoice_id}
                        {isCurrentOrder && (
                          <span className="block text-[10px] text-primary">
                            This order
                          </span>
                        )}
                      </span>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </TableCell>

                  <TableCell className="align-top">
                    <Badge className={getComplaintStatusColor(ticket.status)}>
                      {COMPLAINT_STATUS_LABELS[ticket.status] || ticket.status}
                    </Badge>
                    {isClosedOut && ticket.completed_by?.name && (
                      <div className="mt-1 text-[10px] text-gray-500">
                        by {ticket.completed_by.name}
                      </div>
                    )}
                    {ticket.sla_breach_at && (
                      <div className="mt-1 text-[10px] font-medium text-red-600">
                        SLA breached
                      </div>
                    )}
                  </TableCell>

                  <TableCell className="align-top">
                    <div className="flex flex-col items-start gap-1">
                      <Badge
                        className={getComplaintPriorityColor(ticket.priority)}
                      >
                        {ticket.priority}
                      </Badge>
                      {ticket.sla_priority && (
                        <Badge
                          className={getComplaintSLAPriorityColor(
                            ticket.sla_priority,
                          )}
                        >
                          {ticket.sla_priority}
                        </Badge>
                      )}
                    </div>
                  </TableCell>

                  <TableCell className="align-top text-sm text-gray-600">
                    {ticket.assign_to?.name ||
                      ticket.complaint_team?.team_name || (
                        <span className="text-gray-400">Unassigned</span>
                      )}
                  </TableCell>

                  <TableCell className="align-top text-xs whitespace-nowrap text-gray-600">
                    {formatDate(ticket.created_at)}
                  </TableCell>

                  <TableCell className="align-top text-xs whitespace-nowrap text-gray-600">
                    {ticket.updated_at ? formatDate(ticket.updated_at) : "—"}
                  </TableCell>

                  <TableCell className="align-top">
                    <ExternalLink className="h-3.5 w-3.5 text-gray-400" />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    );
  };

  return (
    <Card>
      <CardHeader
        className="cursor-pointer transition-colors hover:bg-gray-50"
        onClick={() => setIsCollapsed(!isCollapsed)}
      >
        <CardTitle className="flex items-center justify-between text-lg font-semibold text-gray-900">
          <div className="flex items-center gap-2">
            <MessageSquareWarning className="h-5 w-5" />
            Customer Complaint History
            {isLoading && !history ? (
              <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
            ) : (
              <span>({complaintCount})</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-xs">
              {isCollapsed ? "Click to expand" : "Click to collapse"}
            </Badge>
            <div className="transition-transform duration-200 ease-in-out">
              {isCollapsed ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronUp className="h-4 w-4" />
              )}
            </div>
          </div>
        </CardTitle>
        {!isCollapsed && customerName && (
          <p className="text-sm text-gray-500">
            All tickets raised by {customerName}, including ones against other
            orders.
          </p>
        )}
      </CardHeader>

      <div
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          isCollapsed ? "max-h-0 opacity-0" : "max-h-[2000px] opacity-100"
        }`}
      >
        <CardContent className="transition-all duration-300 ease-in-out">
          {renderBody()}
        </CardContent>
      </div>
    </Card>
  );
}
