"use client";

import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DataTable } from "@/components/ui/data-table";
import {
  MoreHorizontal,
  Eye,
  Check,
  TrendingUp,
  ArrowUpDown,
  Copy,
  Trash2,
} from "lucide-react";
import type { FCRTicket } from "../types/complaint.types";
import { ViewFCRDialog } from "./ViewFCRDialog";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";
import { toast } from "sonner";
import { deleteFCRTicket } from "../lib/api/complaintApi";

interface FCRTicketsTableProps {
  data: FCRTicket[];
  onQuickResolve?: (ticket: FCRTicket) => void;
  onConvertToComplaint?: (ticket: FCRTicket) => void;
  onRefresh?: () => void;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  onPageChange?: (page: number) => void;
}

export function FCRTicketsTable({
  data,
  onQuickResolve,
  onConvertToComplaint,
  onRefresh,
  pagination,
  onPageChange,
}: FCRTicketsTableProps) {
  const [viewingTicket, setViewingTicket] = useState<FCRTicket | null>(null);
  const [deletingTicket, setDeletingTicket] = useState<FCRTicket | null>(null);
  const [selectedRowIds, setSelectedRowIds] = useState<Set<string>>(new Set());
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteTicket = async (id: string) => {
    try {
      setIsDeleting(true);
      await deleteFCRTicket(id);
      toast.success("FCR ticket deleted successfully");
      setDeletingTicket(null);
      onRefresh?.();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete FCR ticket",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedRowIds.size === 0) {
      toast.error("Please select at least one ticket to delete");
      return;
    }

    try {
      setIsDeleting(true);
      const deletePromises = Array.from(selectedRowIds).map((id) =>
        deleteFCRTicket(id),
      );
      await Promise.all(deletePromises);
      toast.success(
        `${selectedRowIds.size} FCR ticket(s) deleted successfully`,
      );
      setSelectedRowIds(new Set());
      onRefresh?.();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to delete some tickets",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const toggleRowSelection = (id: string) => {
    setSelectedRowIds((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const toggleAllRows = (checked: boolean) => {
    if (checked) {
      setSelectedRowIds(new Set(data.map((item) => item.id)));
    } else {
      setSelectedRowIds(new Set());
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-orange-100 text-orange-800 border-orange-200";
      case "inprogress":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "resolved":
        return "bg-green-100 text-green-800 border-green-200";
      case "closed":
        return "bg-gray-100 text-gray-800 border-gray-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "bg-red-100 text-red-800 border-red-200";
      case "medium":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "low":
        return "bg-green-100 text-green-800 border-green-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getResolutionTimeDisplay = (ticket: FCRTicket) => {
    if (ticket.fcr_resolved_at && ticket.created_at) {
      const resolved = new Date(ticket.fcr_resolved_at);
      const created = new Date(ticket.created_at);
      const minutes = Math.floor(
        (resolved.getTime() - created.getTime()) / (1000 * 60),
      );
      return `${minutes}m`;
    }
    return null;
  };

  const columns: ColumnDef<FCRTicket>[] = [
    {
      id: "select",
      header: () => (
        <input
          type="checkbox"
          checked={selectedRowIds.size === data.length && data.length > 0}
          onChange={(e) => toggleAllRows(e.target.checked)}
          className="w-4 h-4 rounded border-gray-300"
        />
      ),
      cell: ({ row }) => (
        <input
          type="checkbox"
          checked={selectedRowIds.has(row.original.id)}
          onChange={() => toggleRowSelection(row.original.id)}
          className="w-4 h-4 rounded border-gray-300"
        />
      ),
      enableSorting: false,
      enableHiding: false,
    },
    {
      accessorKey: "ticket_number",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer"
          >
            Ticket #
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => (
        <div className="font-mono text-sm font-medium">
          {row.getValue("ticket_number")}
        </div>
      ),
    },
    {
      accessorKey: "title",
      header: "Subject",
      cell: ({ row }) => (
        <div className="max-w-[200px] truncate font-medium">
          {row.getValue("title")}
        </div>
      ),
    },
    {
      accessorKey: "order_invoice_id",
      header: "Order Invoice",
      cell: ({ row }) =>
        row.original.order_invoice_id ? (
          <div className="font-mono text-sm font-medium">
            {row.original.order_invoice_id}
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">Not linked</span>
        ),
    },
    {
      accessorKey: "customer_name",
      header: "Customer",
      cell: ({ row }) => {
        const ticket = row.original;
        return (
          <div className="space-y-1">
            <div className="font-medium">{ticket.customer_name}</div>
            <div className="text-sm text-muted-foreground">
              {ticket.customer_number}
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "status",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer"
          >
            Status
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => {
        const status = row.getValue("status") as string;
        return <Badge className={getStatusColor(status)}>{status}</Badge>;
      },
    },
    {
      accessorKey: "priority",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer"
          >
            Priority
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => {
        const priority = row.getValue("priority") as string;
        return <Badge className={getPriorityColor(priority)}>{priority}</Badge>;
      },
    },
    {
      id: "resolution_time",
      header: "Resolution Time",
      cell: ({ row }) => {
        const ticket = row.original;
        const time = getResolutionTimeDisplay(ticket);
        return time ? (
          <Badge variant="outline" className="text-green-600 border-green-200">
            <Check className="h-3 w-3 mr-1" />
            {time}
          </Badge>
        ) : (
          <span className="text-muted-foreground text-sm">-</span>
        );
      },
    },
    {
      accessorKey: "customer_satisfied",
      header: "Satisfaction",
      cell: ({ row }) => {
        const satisfied = row.original.customer_satisfied;
        if (satisfied === undefined) {
          return <span className="text-muted-foreground text-sm">-</span>;
        }
        return (
          <Badge
            className={
              satisfied ? "bg-green-500 text-white" : "bg-red-500 text-white"
            }
          >
            {satisfied ? "Satisfied" : "Unsatisfied"}
          </Badge>
        );
      },
    },
    {
      accessorKey: "created_at",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer"
          >
            Created
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => {
        const date = new Date(row.getValue("created_at"));
        return (
          <div className="text-sm text-muted-foreground">
            {date.toLocaleDateString()}
          </div>
        );
      },
    },
    {
      id: "actions",
      enableHiding: false,
      cell: ({ row }) => {
        const ticket = row.original;
        const isResolved = ["resolved", "closed"].includes(ticket.status);

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0 cursor-pointer">
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setViewingTicket(ticket)}
                className="cursor-pointer"
              >
                <Eye className="mr-2 h-4 w-4" />
                View Details
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {!isResolved && (
                <>
                  <DropdownMenuItem
                    onClick={() => onQuickResolve?.(ticket)}
                    className="cursor-pointer text-green-600"
                  >
                    <Check className="mr-2 h-4 w-4" />
                    Quick Resolve
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => onConvertToComplaint?.(ticket)}
                    className="cursor-pointer text-orange-600"
                  >
                    <TrendingUp className="mr-2 h-4 w-4" />
                    Convert to Complaint
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                </>
              )}
              <DropdownMenuItem
                onClick={() => setDeletingTicket(ticket)}
                className="cursor-pointer text-destructive"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <>
      <div className="space-y-4 w-full">
        {/* Bulk Actions Toolbar */}
        {selectedRowIds.size > 0 && (
          <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800 gap-2">
            <span className="text-sm font-medium">
              {selectedRowIds.size} selected
            </span>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleBulkDelete}
              disabled={isDeleting}
              className="h-8 px-3 text-sm whitespace-nowrap"
            >
              {isDeleting ? "..." : "Delete Selected"}
            </Button>
          </div>
        )}

        <DataTable
          columns={columns}
          data={data}
          pagination={pagination}
          onPageChange={onPageChange}
        />
      </div>

      {/* View Details Dialog */}
      {viewingTicket && (
        <ViewFCRDialog
          ticket={viewingTicket}
          open={!!viewingTicket}
          onOpenChange={(open) => !open && setViewingTicket(null)}
        />
      )}

      {/* Delete Confirmation Dialog */}
      {deletingTicket && (
        <DeleteConfirmDialog
          open={!!deletingTicket}
          item={deletingTicket}
          itemType="FCR Ticket"
          onOpenChange={(open) => !open && setDeletingTicket(null)}
          onConfirm={async () => {
            await handleDeleteTicket(deletingTicket.id);
          }}
        />
      )}
    </>
  );
}
