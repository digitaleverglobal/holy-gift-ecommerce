"use client";

import { useState, Suspense, useTransition, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/ui/data-table";
import { Plus, Search } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  MoreHorizontal,
  Eye,
  Edit,
  Trash2,
  UserPlus,
  CheckCircle,
  XCircle,
  User,
  UserMinus,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  completeSupportTicket,
  deleteSupportTicket,
  unassignSupportTicket,
} from "../lib/api/support-tickets";
import { toast } from "sonner";
import { AddSupportTicketDialog } from "./AddSupportTicketDialog";
import { ViewSupportTicketDialog } from "./ViewSupportTicketDialog";
import { EditSupportTicketDialog } from "./EditSupportTicketDialog";
import { AssignTicketDialog } from "./AssignTicketDialog";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";
import SupportSummary from "./SupportSummary";
import SupportNoteComponent from "./SupportNoteComponent";
import { useRouter, useSearchParams } from "next/navigation";
import { useDebounce } from "@/hook/useDebounce";
import SupportSummarySkeleton from "./skeletons/SupportSummarySkeleton";
import {
  SupportTicket,
  SupportTicketsPartialResponse,
  SupportTicketsSummaryResponse,
} from "../types/supportType";
import Pagination from "@/components/Shared/Pagination";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "../../permission/lib/constants";
import { useSession } from "next-auth/react";

const statusColors = {
  pending: "bg-yellow-100 text-yellow-800",
  inprogress: "bg-blue-100 text-blue-800",
  resolved: "bg-green-100 text-green-800",
  closed: "bg-gray-100 text-gray-800",
};

const priorityColors = {
  low: "bg-green-100 text-green-800",
  medium: "bg-yellow-100 text-yellow-800",
  high: "bg-red-100 text-red-800",
};

export function SupportTicketsTab({
  supportResponse,
  supportSummaryResponse,
}: {
  supportResponse: SupportTicketsPartialResponse;
  supportSummaryResponse: Promise<SupportTicketsSummaryResponse>;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = useSession();
  const statusFilter = searchParams?.get("status") || "all";
  const priorityFilter = searchParams?.get("priority") || "all";
  const search = searchParams?.get("search") || "";

  // Determine if current user can re-assign/delete tickets (only superadmin)
  const canReAssignTicket = session?.user?.role === "superadmin";
  const canDeleteTicket = session?.user?.role === "superadmin";

  // Dialog states
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [viewTicket, setViewTicket] = useState<SupportTicket | null>(null);
  const [editTicket, setEditTicket] = useState<SupportTicket | null>(null);
  const [assignTicket, setAssignTicket] = useState<SupportTicket | null>(null);
  const [deleteTicket, setDeleteTicket] = useState<SupportTicket | null>(null);
  const [searchInput, setSearchInput] = useState(search); // initialize from query param
  const debouncedSearch = useDebounce(searchInput, 300); // debounce 300ms
  const [isPending, startTransition] = useTransition();

  const tickets = supportResponse.supports;
  const pagination = supportResponse.pagination;

  // Helpers to update query params
  const updateQuery = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams?.toString());
    if (!value || value === "all") {
      params.delete(key);
    } else {
      params.set(key, value);
    }

    // Reset page to 1 when searching or filtering (but not when changing page itself)
    if (key !== "page") {
      params.delete("page");
    }

    startTransition(() => {
      router.push(`?${params.toString()}`, { scroll: false });
    });
  };
  useEffect(() => {
    if (debouncedSearch !== search) {
      updateQuery("search", debouncedSearch);
    }
  }, [debouncedSearch]);

  // Pagination
  const currentPage = Number(searchParams?.get("page") || 1);

  const handleAddTicket = () => {
    // fetchTickets();
    router.refresh();
    setIsAddDialogOpen(false);
  };

  const handleEditTicket = () => {
    // fetchTickets();
    router.refresh();
    setEditTicket(null);
    toast.success("Support ticket updated successfully");
  };

  const handleAssignTicket = () => {
    // fetchTickets();
    router.refresh();
    setAssignTicket(null);
    toast.success("Ticket assigned successfully");
  };

  const handleUnassignTicket = async (ticket: SupportTicket) => {
    try {
      await unassignSupportTicket(ticket.id);
      router.refresh();
      toast.success("Ticket unassigned successfully");
    } catch (error: any) {
      toast.error(
        error.response?.data?.error?.message || "Failed to unassign ticket"
      );
    }
  };

  const handleCompleteTicket = async (
    ticket: SupportTicket,
    status: "resolved" | "closed"
  ) => {
    try {
      await completeSupportTicket(ticket.id, { status });
      // fetchTickets();
      router.refresh();
      toast.success(`Ticket ${status} successfully`);
    } catch (error) {
      toast.error(`Failed to ${status} ticket`);
    }
  };

  const handleDeleteTicket = async (ticketId: string) => {
    try {
      await deleteSupportTicket(ticketId);
      // fetchTickets();
      router.refresh();
      setDeleteTicket(null);
      toast.success("Support ticket deleted successfully");
    } catch (error) {
      toast.error("Failed to delete support ticket");
    }
  };

  const columns: ColumnDef<SupportTicket>[] = [
    {
      accessorKey: "ticket_number",
      header: "Ticket #",
      cell: ({ row }) => (
        <div className="font-mono text-sm">{row.getValue("ticket_number")}</div>
      ),
    },
    {
      accessorKey: "title",
      header: "Title",
      cell: ({ row }) => (
        <div>
          <div className="font-medium max-w-[200px] text-wrap">
            {row.getValue("title")}
          </div>
          <div className="text-sm text-muted-foreground ">
            {row.original.customer_name}
          </div>
        </div>
      ),
    },
    {
      accessorKey: "support_category",
      header: "Category",
      cell: ({ row }) => {
        const category = row.original.support_category;
        return (
          <Badge variant="outline" className="text-xs">
            {category.category_name}
          </Badge>
        );
      },
    },
    {
      accessorKey: "assign_to",
      header: "Assigned To",
      cell: ({ row }) => {
        const assignedTo = row.getValue("assign_to") as any;

        if (!assignedTo) {
          return (
            <div className="flex items-center gap-2 text-gray-500">
              <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                <User className="w-4 h-4 text-gray-400" />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-medium">No one assigned</span>
                <span className="text-xs text-gray-400">Unassigned</span>
              </div>
            </div>
          );
        }

        return (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
              <User className="w-4 h-4 text-blue-600" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-medium text-gray-900">
                {assignedTo.name || "Unknown"}
              </span>
              <span className="text-xs text-gray-500 truncate max-w-[120px]">
                {assignedTo.email || "No email"}
              </span>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "priority",
      header: "Priority",
      cell: ({ row }) => {
        const priority = row.getValue("priority") as string;
        return (
          <Badge
            className={`capitalize ${
              priorityColors[priority as keyof typeof priorityColors]
            }`}
          >
            {priority}
          </Badge>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.getValue("status") as string;
        return (
          <Badge
            className={`capitalize ${
              statusColors[status as keyof typeof statusColors]
            }`}
          >
            {status}
          </Badge>
        );
      },
    },
    {
      accessorKey: "created_at",
      header: "Created",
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
      id: "note",
      header: "Note",
      cell: ({ row }) => {
        const ticket = row.original;
        return <SupportNoteComponent supportId={ticket.id} />;
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const ticket = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setViewTicket(ticket)}>
                <Eye className="mr-2 h-4 w-4" />
                View Details
              </DropdownMenuItem>
              {canReAssignTicket && ticket.assign_to ? (
                <DropdownMenuItem onClick={() => handleUnassignTicket(ticket)}>
                  <UserMinus className="mr-2 h-4 w-4" />
                  Unassign Ticket
                </DropdownMenuItem>
              ) : canReAssignTicket && !ticket.assign_to ? (
                <DropdownMenuItem onClick={() => setAssignTicket(ticket)}>
                  <UserPlus className="mr-2 h-4 w-4" />
                  Assign Ticket
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuItem onClick={() => setEditTicket(ticket)}>
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {ticket.status !== "resolved" && (
                <DropdownMenuItem
                  onClick={() => handleCompleteTicket(ticket, "resolved")}
                >
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Mark Resolved
                </DropdownMenuItem>
              )}
              {ticket.status !== "closed" && (
                <DropdownMenuItem
                  onClick={() => handleCompleteTicket(ticket, "closed")}
                >
                  <XCircle className="mr-2 h-4 w-4" />
                  Close Ticket
                </DropdownMenuItem>
              )}
              {canDeleteTicket && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => setDeleteTicket(ticket)}
                    className="text-destructive"
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header with Add Button */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-xl font-semibold">Support Tickets</h2>
          <p className="text-sm text-muted-foreground">
            {canReAssignTicket
              ? "Manage all customer support tickets and track their resolution progress."
              : "View and manage your assigned support tickets."}
          </p>
        </div>

        <StrictUserPermissionsWrapper permission={PERMISSIONS.SUPPORT.MANAGE}>
          <Button onClick={() => setIsAddDialogOpen(true)} className="w-fit">
            <Plus className="mr-2 h-4 w-4" />
            Create Ticket
          </Button>
        </StrictUserPermissionsWrapper>
      </div>

      {/* Stats Cards */}
      <Suspense fallback={<SupportSummarySkeleton />}>
        <SupportSummary supportSummaryResponse={supportSummaryResponse} />
      </Suspense>
      {/* Search and Filter */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center space-x-2">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search tickets..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="max-w-sm"
              />

              {/* <Input
                placeholder="Search tickets..."
                defaultValue={search}
                onBlur={(e) => updateQuery("search", e.target.value)}
                className="max-w-sm"
              /> */}
            </div>
            <div className="flex gap-2">
              <Select
                value={statusFilter}
                onValueChange={(v) => updateQuery("status", v)}
              >
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="inprogress">In Progress</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={priorityFilter}
                onValueChange={(v) => updateQuery("priority", v)}
              >
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priority</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <DataTable columns={columns} data={tickets} />
          {/* Pagination */}
          <Pagination
            pagination={pagination}
            currentPage={currentPage}
            updateQuery={updateQuery}
          />
        </CardContent>
      </Card>

      {/* Dialogs */}
      <AddSupportTicketDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        onSuccess={handleAddTicket}
      />

      <StrictUserPermissionsWrapper permission={PERMISSIONS.SUPPORT.MANAGE}>
        <ViewSupportTicketDialog
          ticket={viewTicket}
          open={!!viewTicket}
          onOpenChange={(open) => !open && setViewTicket(null)}
        />
      </StrictUserPermissionsWrapper>

      <StrictUserPermissionsWrapper permission={PERMISSIONS.SUPPORT.MANAGE}>
        <EditSupportTicketDialog
          ticket={editTicket}
          open={!!editTicket}
          onOpenChange={(open) => !open && setEditTicket(null)}
          onSuccess={handleEditTicket}
        />
      </StrictUserPermissionsWrapper>

      {canReAssignTicket && (
        <StrictUserPermissionsWrapper permission={PERMISSIONS.SUPPORT.MANAGE}>
          <AssignTicketDialog
            ticket={assignTicket}
            open={!!assignTicket}
            onOpenChange={(open) => !open && setAssignTicket(null)}
            onSuccess={handleAssignTicket}
          />
        </StrictUserPermissionsWrapper>
      )}

      {canDeleteTicket && (
        <StrictUserPermissionsWrapper permission={PERMISSIONS.SUPPORT.MANAGE}>
          <DeleteConfirmDialog
            item={deleteTicket}
            itemType="support ticket"
            open={!!deleteTicket}
            onOpenChange={(open) => !open && setDeleteTicket(null)}
            onConfirm={() => deleteTicket && handleDeleteTicket(deleteTicket.id)}
          />
        </StrictUserPermissionsWrapper>
      )}
    </div>
  );
}
