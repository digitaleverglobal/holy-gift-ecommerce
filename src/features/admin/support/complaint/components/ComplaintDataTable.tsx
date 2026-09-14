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
import { bulkDeleteComplaints, deleteComplaint } from "../lib/api/complaintApi";
import {
  MoreHorizontal,
  Edit,
  Trash2,
  Eye,
  ArrowUpDown,
  Copy,
  Check,
  User,
  Users,
  AlertTriangle,
  Clock,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { ViewComplaintDialog } from "./ViewComplaintDialog";
import { EditComplaintDialog } from "./EditComplaintDialog";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";
import { ResolveComplaintDialog } from "./ResolveComplaintDialog";
import { CloseComplaintDialog } from "./CloseComplaintDialog";
import { AssignComplaintDialog } from "./AssignComplaintDialog";
import { EscalateComplaintDialogV2 as EscalateComplaintDialog } from "./EscalateComplaintDialogV2";
import type {
  Complaint,
  ComplaintFilters as ComplaintFiltersType,
  SupportStatus,
  SupportPriority,
} from "../types/complaint.types";

interface ComplaintDataTableProps {
  data: Array<Complaint & { id?: string }>;
  teams?: Array<{ _id: string; team_name: string; team_code?: string }>;
  onRefresh?: () => void;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  onPageChange?: (page: number) => void;
}

export function ComplaintDataTable({
  data,
  teams = [],
  onRefresh,
  pagination,
  onPageChange,
}: ComplaintDataTableProps) {
  const [viewingTicket, setViewingTicket] = useState<Complaint | null>(null);
  const [editingTicket, setEditingTicket] = useState<Complaint | null>(null);
  const [deletingTicket, setDeletingTicket] = useState<Complaint | null>(null);
  const [resolvingTicket, setResolvingTicket] = useState<Complaint | null>(
    null,
  );
  const [closingTicket, setClosingTicket] = useState<Complaint | null>(null);
  const [assigningTicket, setAssigningTicket] = useState<Complaint | null>(
    null,
  );
  const [escalatingTicket, setEscalatingTicket] = useState<Complaint | null>(
    null,
  );
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [selectedRowIds, setSelectedRowIds] = useState<Set<string>>(new Set());
  const [isDeleting, setIsDeleting] = useState(false);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);

  const handleDeleteComplaint = async (id: string) => {
    try {
      setIsDeleting(true);
      await deleteComplaint(id);
      toast.success("Complaint deleted successfully");
      setDeletingTicket(null);
      onRefresh?.();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete complaint",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedRowIds.size === 0) {
      toast.error("Please select at least one complaint to delete");
      return;
    }

    try {
      setIsDeleting(true);
      const deletedCount = await bulkDeleteComplaints(
        Array.from(selectedRowIds),
      );
      toast.success(`${deletedCount} complaint(s) deleted successfully`);
      setSelectedRowIds(new Set());
      setShowBulkDeleteConfirm(false);
      onRefresh?.();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to delete some complaints",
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
      setSelectedRowIds(
        new Set(data.map((item) => item.id || item._id).filter(Boolean)),
      );
    } else {
      setSelectedRowIds(new Set());
    }
  };

  const copyToClipboard = async (text: string, fieldName: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldName);
      setTimeout(() => setCopiedField(null), 2000);
      toast.success(`${fieldName} copied to clipboard`);
    } catch (error) {
      toast.error(`Failed to copy ${fieldName}`);
      console.error("Copy to clipboard error:", error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-orange-100 text-orange-800 border-orange-200 text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5";
      case "inprogress":
        return "bg-blue-100 text-blue-800 border-blue-200 text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5";
      case "resolved":
        return "bg-green-100 text-green-800 border-green-200 text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5";
      case "closed":
        return "bg-gray-100 text-gray-800 border-gray-200 text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200 text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "bg-red-100 text-red-800 border-red-200 text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5";
      case "medium":
        return "bg-yellow-100 text-yellow-800 border-yellow-200 text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5";
      case "low":
        return "bg-green-100 text-green-800 border-green-200 text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200 text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5";
    }
  };

  const getSLAPriorityColor = (slaPriority?: string) => {
    switch (slaPriority) {
      case "critical":
        return "bg-red-600 text-white border-red-700 text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5";
      case "urgent":
        return "bg-orange-500 text-white border-orange-600 text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5";
      case "normal":
        return "bg-blue-100 text-blue-800 border-blue-200 text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200 text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5";
    }
  };

  const getSLAStatusBadge = (ticket: Complaint) => {
    if (ticket.sla_breach_at) {
      return (
        <Badge className="bg-red-600 text-white border-red-700 text-[10px] sm:text-xs px-1 sm:px-2 py-0.5">
          <AlertTriangle className="h-2.5 w-2.5 sm:h-3 sm:w-3 mr-0.5 sm:mr-1" />
          <span className="hidden xs:inline">Breached</span>
          <span className="xs:hidden">!</span>
        </Badge>
      );
    }
    if (ticket.sla_warning_level && ticket.sla_warning_level >= 3) {
      return (
        <Badge className="bg-orange-500 text-white border-orange-600 text-[10px] sm:text-xs px-1 sm:px-2 py-0.5">
          <Clock className="h-2.5 w-2.5 sm:h-3 sm:w-3 mr-0.5 sm:mr-1" />
          <span className="hidden xs:inline">Critical</span>
          <span className="xs:hidden">!!</span>
        </Badge>
      );
    }
    if (ticket.sla_warning_level && ticket.sla_warning_level >= 2) {
      return (
        <Badge className="bg-yellow-500 text-white border-yellow-600 text-[10px] sm:text-xs px-1 sm:px-2 py-0.5">
          <Clock className="h-2.5 w-2.5 sm:h-3 sm:w-3 mr-0.5 sm:mr-1" />
          <span className="hidden xs:inline">Warn</span>
          <span className="xs:hidden">W</span>
        </Badge>
      );
    }
    if (ticket.sla_warning_level) {
      return (
        <Badge className="bg-blue-100 text-blue-800 border-blue-200 text-[10px] sm:text-xs px-1 sm:px-2 py-0.5">
          <Clock className="h-2.5 w-2.5 sm:h-3 sm:w-3 mr-0.5 sm:mr-1" />
          OK
        </Badge>
      );
    }
    return null;
  };

  const getEscalationBadge = (level?: number) => {
    if (!level || level === 0) return null;
    const levelLabels: Record<number, string> = {
      1: "L1",
      2: "L2",
      3: "L3",
    };
    return (
      <Badge className="bg-purple-100 text-purple-800 border-purple-200 text-[10px] sm:text-xs px-1 sm:px-2 py-0.5">
        <TrendingUp className="h-2.5 w-2.5 sm:h-3 sm:w-3 mr-0.5 sm:mr-1" />
        {levelLabels[level] || `L${level}`}
      </Badge>
    );
  };

  const getDeadlineDisplay = (deadline?: string, breachAt?: string) => {
    if (breachAt) {
      const breachedDate = new Date(breachAt);
      const now = new Date();
      const hoursLate = Math.floor(
        (now.getTime() - breachedDate.getTime()) / (1000 * 60 * 60),
      );
      return (
        <span className="text-red-600 font-medium text-[10px] sm:text-xs">
          {hoursLate}h late
        </span>
      );
    }
    if (deadline) {
      const deadlineDate = new Date(deadline);
      const now = new Date();
      const hoursLeft = Math.floor(
        (deadlineDate.getTime() - now.getTime()) / (1000 * 60 * 60),
      );
      if (hoursLeft < 0) {
        return (
          <span className="text-red-600 font-medium text-[10px] sm:text-xs">
            Overdue
          </span>
        );
      }
      if (hoursLeft < 24) {
        return (
          <span className="text-orange-600 font-medium text-[10px] sm:text-xs">
            {hoursLeft}h
          </span>
        );
      }
      return (
        <span className="text-muted-foreground text-[10px] sm:text-xs">
          {deadlineDate.toLocaleDateString()}
        </span>
      );
    }
    return (
      <span className="text-muted-foreground text-[10px] sm:text-xs">-</span>
    );
  };

  const columns: ColumnDef<Complaint>[] = [
    {
      id: "select",
      header: ({ table }) => (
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
          checked={selectedRowIds.has(row.original.id || row.original._id)}
          onChange={() =>
            toggleRowSelection(row.original.id || row.original._id)
          }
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
            className="cursor-pointer h-8 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm"
          >
            <span className="hidden xs:inline">Ticket #</span>
            <span className="xs:hidden">#</span>
            <ArrowUpDown className="ml-1 sm:ml-2 h-3 w-3 sm:h-4 sm:w-4" />
          </Button>
        );
      },
      cell: ({ row }) => (
        <div className="font-mono text-xs sm:text-sm font-medium">
          {row.getValue("ticket_number")}
        </div>
      ),
    },
    {
      accessorKey: "title",
      header: "Subject",
      cell: ({ row }) => (
        <div
          className="max-w-[150px] sm:max-w-[200px] truncate font-medium"
          title={row.getValue("title")}
        >
          {row.getValue("title")}
        </div>
      ),
    },
    {
      accessorKey: "order_invoice_id",
      header: "Order Invoice",
      cell: ({ row }) =>
        row.original.order_invoice_id ? (
          <div className="font-mono text-xs font-medium sm:text-sm">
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
          <div className="space-y-1 min-w-[140px] sm:min-w-[180px]">
            <div className="flex items-center gap-1 sm:gap-2">
              <span className="font-medium text-xs sm:text-sm truncate flex-1">
                {ticket.customer_name}
              </span>
              <Button
                variant="ghost"
                size="sm"
                className="h-4 w-4 p-0 cursor-pointer flex-shrink-0"
                onClick={() =>
                  copyToClipboard(ticket.customer_name, "Customer Name")
                }
              >
                {copiedField === `name-${ticket._id}` ? (
                  <Check className="h-3 w-3 text-green-600" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </Button>
            </div>
            <div className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm text-muted-foreground">
              <span
                className="cursor-pointer hover:text-foreground truncate flex-1"
                onClick={() =>
                  copyToClipboard(ticket.customer_number, "Customer Number")
                }
              >
                {ticket.customer_number}
              </span>
              <Button
                variant="ghost"
                size="sm"
                className="h-4 w-4 p-0 cursor-pointer flex-shrink-0"
                onClick={() =>
                  copyToClipboard(ticket.customer_number, "Customer Number")
                }
              >
                {copiedField === `number-${ticket._id}` ? (
                  <Check className="h-3 w-3 text-green-600" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </Button>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "complaint_team",
      header: "Team",
      cell: ({ row }) => {
        const team = row.original.complaint_team;
        return team ? (
          <Badge variant="outline">{team.team_name}</Badge>
        ) : (
          <span className="text-muted-foreground text-sm">Unassigned</span>
        );
      },
    },
    {
      accessorKey: "assign_to",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer h-8 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm"
          >
            <User className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden xs:inline">Assigned To</span>
            <span className="xs:hidden">To</span>
            <ArrowUpDown className="ml-1 sm:ml-2 h-3 w-3 sm:h-4 sm:w-4" />
          </Button>
        );
      },
      cell: ({ row }) => {
        const assignedTo = row.original.assign_to;
        const assignedTeam = row.original.complaint_team;

        // Show agent name if assigned to an individual
        if (assignedTo) {
          return (
            <div className="flex items-center gap-1 sm:gap-2">
              <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                <User className="w-3 h-3 sm:w-4 sm:h-4 text-blue-600" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs sm:text-sm font-medium text-gray-900 truncate">
                  {assignedTo.name || "Unknown"}
                </span>
                <span className="text-[10px] sm:text-xs text-gray-500 hidden sm:inline">
                  Agent
                </span>
              </div>
            </div>
          );
        }

        // Show team name if assigned to a team
        if (assignedTeam) {
          return (
            <div className="flex items-center gap-1 sm:gap-2">
              <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0">
                <Users className="w-3 h-3 sm:w-4 sm:h-4 text-purple-600" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs sm:text-sm font-medium text-gray-900 truncate">
                  {assignedTeam.team_name || "Unknown Team"}
                </span>
                <span className="text-[10px] sm:text-xs text-gray-500 hidden sm:inline">
                  Team
                </span>
              </div>
            </div>
          );
        }

        // No assignment
        return (
          <div className="flex items-center gap-1 sm:gap-2 text-gray-500">
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
              <User className="w-3 h-3 sm:w-4 sm:h-4 text-gray-400" />
            </div>
            <div className="flex flex-col">
              <span className="text-xs sm:text-sm font-medium truncate">
                Unassigned
              </span>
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
            className="cursor-pointer h-8 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm"
          >
            Status
            <ArrowUpDown className="ml-1 sm:ml-2 h-3 w-3 sm:h-4 sm:w-4" />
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
            className="cursor-pointer h-8 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm"
          >
            Priority
            <ArrowUpDown className="ml-1 sm:ml-2 h-3 w-3 sm:h-4 sm:w-4" />
          </Button>
        );
      },
      cell: ({ row }) => {
        const priority = row.getValue("priority") as string;
        return <Badge className={getPriorityColor(priority)}>{priority}</Badge>;
      },
    },
    {
      id: "sla_status",
      header: "SLA Status",
      cell: ({ row }) => {
        const ticket = row.original;
        return (
          <div className="flex flex-col gap-1">
            {ticket.sla_priority && (
              <Badge className={getSLAPriorityColor(ticket.sla_priority)}>
                {ticket.sla_priority}
              </Badge>
            )}
            {getSLAStatusBadge(ticket)}
            {getEscalationBadge(ticket.escalation_level)}
          </div>
        );
      },
    },
    {
      id: "sla_deadline",
      header: "SLA Deadline",
      cell: ({ row }) => {
        const ticket = row.original;
        return getDeadlineDisplay(ticket.sla_deadline, ticket.sla_breach_at);
      },
    },
    {
      accessorKey: "created_at",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer h-8 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm"
          >
            Created
            <ArrowUpDown className="ml-1 sm:ml-2 h-3 w-3 sm:h-4 sm:w-4" />
          </Button>
        );
      },
      cell: ({ row }) => {
        const date = new Date(row.getValue("created_at"));
        return (
          <div className="text-xs sm:text-sm text-muted-foreground">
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
        const isResolvedOrClosed = ["resolved", "closed"].includes(
          ticket.status,
        );

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="h-7 w-7 sm:h-8 sm:w-8 p-0 cursor-pointer"
              >
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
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
              <DropdownMenuItem
                onClick={() => setEditingTicket(ticket)}
                className="cursor-pointer"
              >
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {!isResolvedOrClosed && (
                <>
                  <DropdownMenuItem
                    onClick={() => setAssigningTicket(ticket)}
                    className="cursor-pointer"
                  >
                    <User className="mr-2 h-4 w-4" />
                    Assign
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setEscalatingTicket(ticket)}
                    className="cursor-pointer"
                  >
                    <TrendingUp className="mr-2 h-4 w-4" />
                    Escalate
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setResolvingTicket(ticket)}
                    className="cursor-pointer"
                  >
                    <Check className="mr-2 h-4 w-4" />
                    Mark Resolved
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setClosingTicket(ticket)}
                    className="cursor-pointer"
                  >
                    <Clock className="mr-2 h-4 w-4" />
                    Close Ticket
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
      <div className="space-y-3 sm:space-y-4 w-full">
        {selectedRowIds.size > 0 && (
          <div className="flex items-center justify-between p-2 sm:p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800 gap-2">
            <span className="text-xs sm:text-sm font-medium">
              {selectedRowIds.size} selected
            </span>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setShowBulkDeleteConfirm(true)}
              disabled={isDeleting}
              className="h-7 sm:h-8 px-2 sm:px-3 text-xs sm:text-sm whitespace-nowrap"
            >
              {isDeleting ? "..." : `Delete`}
            </Button>
          </div>
        )}
        <DataTable columns={columns} data={data} />
      </div>

      {viewingTicket && (
        <ViewComplaintDialog
          ticket={viewingTicket}
          open={!!viewingTicket}
          onOpenChange={(open) => !open && setViewingTicket(null)}
        />
      )}

      {editingTicket && (
        <EditComplaintDialog
          ticket={editingTicket}
          teams={teams}
          open={!!editingTicket}
          onOpenChange={(open) => !open && setEditingTicket(null)}
          onSuccess={() => {
            setEditingTicket(null);
            onRefresh?.();
          }}
        />
      )}

      {deletingTicket && (
        <DeleteConfirmDialog
          open={!!deletingTicket}
          item={deletingTicket}
          itemType="Complaint"
          onOpenChange={(open) => !open && setDeletingTicket(null)}
          onConfirm={async () => {
            await handleDeleteComplaint(
              deletingTicket.id || deletingTicket._id,
            );
          }}
        />
      )}

      {showBulkDeleteConfirm && (
        <DeleteConfirmDialog
          open={showBulkDeleteConfirm}
          item={{ name: `${selectedRowIds.size} selected complaint(s)` }}
          itemType="Selected Complaints"
          onOpenChange={setShowBulkDeleteConfirm}
          onConfirm={handleBulkDelete}
        />
      )}

      {resolvingTicket && (
        <ResolveComplaintDialog
          ticket={resolvingTicket}
          open={!!resolvingTicket}
          onOpenChange={(open) => !open && setResolvingTicket(null)}
          onSuccess={() => {
            setResolvingTicket(null);
            onRefresh?.();
          }}
        />
      )}

      {closingTicket && (
        <CloseComplaintDialog
          ticket={closingTicket}
          open={!!closingTicket}
          onOpenChange={(open) => !open && setClosingTicket(null)}
          onSuccess={() => {
            setClosingTicket(null);
            onRefresh?.();
          }}
        />
      )}

      {assigningTicket && (
        <AssignComplaintDialog
          ticket={assigningTicket}
          open={!!assigningTicket}
          onOpenChange={(open) => !open && setAssigningTicket(null)}
          onSuccess={() => {
            setAssigningTicket(null);
            onRefresh?.();
          }}
        />
      )}

      {escalatingTicket && (
        <EscalateComplaintDialog
          ticket={escalatingTicket}
          open={!!escalatingTicket}
          onOpenChange={(open) => !open && setEscalatingTicket(null)}
          onSuccess={() => {
            setEscalatingTicket(null);
            onRefresh?.();
          }}
        />
      )}
    </>
  );
}
