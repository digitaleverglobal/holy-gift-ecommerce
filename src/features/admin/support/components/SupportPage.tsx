"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/ui/data-table";
import { Plus, Search, Filter } from "lucide-react";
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
  getSupportTickets,
  getSupportTicketsSummary,
  SupportTicket,
} from "../lib/api/support-tickets";
import { toast } from "sonner";
import { AddSupportTicketDialog } from "./AddSupportTicketDialog";
import { ViewSupportTicketDialog } from "./ViewSupportTicketDialog";
import { EditSupportTicketDialog } from "./EditSupportTicketDialog";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";
import { AssignTicketDialog } from "./AssignTicketDialog";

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

export default function SupportTicketsPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [filteredTickets, setFilteredTickets] = useState<SupportTicket[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  type TicketCategorySummary = { _id: string; category: string; count: number };
  const [summary, setSummary] = useState<{
    total_tickets: number;
    pending_tickets: number;
    inprogress_tickets: number;
    resolved_tickets: number;
    closed_tickets: number;
    high_priority_tickets: number;
    tickets_by_category: TicketCategorySummary[];
    recent_tickets: number;
  }>({
    total_tickets: 0,
    pending_tickets: 0,
    inprogress_tickets: 0,
    resolved_tickets: 0,
    closed_tickets: 0,
    high_priority_tickets: 0,
    tickets_by_category: [],
    recent_tickets: 0,
  });

  // Dialog states
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [viewTicket, setViewTicket] = useState<SupportTicket | null>(null);
  const [editTicket, setEditTicket] = useState<SupportTicket | null>(null);
  const [assignTicket, setAssignTicket] = useState<SupportTicket | null>(null);
  const [deleteTicket, setDeleteTicket] = useState<SupportTicket | null>(null);

  // Fetch data
  const fetchTickets = async () => {
    try {
      setLoading(true);
      const [ticketsResponse, summaryResponse] = await Promise.all([
        getSupportTickets({
          page: 1,
          limit: 100,
          sort: "created_at",
          order: "desc",
        }),
        getSupportTicketsSummary(),
      ]);

      setTickets(ticketsResponse.data.supports);
      setSummary(summaryResponse.data);
    } catch (error) {
      toast.error("Failed to fetch support tickets");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  // Filter tickets based on search term, status, and priority
  useEffect(() => {
    let filtered = tickets.filter(
      (ticket) =>
        ticket.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ticket.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ticket.ticket_number.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (statusFilter !== "all") {
      filtered = filtered.filter((ticket) => ticket.status === statusFilter);
    }

    if (priorityFilter !== "all") {
      filtered = filtered.filter(
        (ticket) => ticket.priority === priorityFilter
      );
    }

    setFilteredTickets(filtered);
  }, [searchTerm, statusFilter, priorityFilter, tickets]);

  const handleAddTicket = () => {
    fetchTickets();
    setIsAddDialogOpen(false);
    toast.success("Support ticket created successfully");
  };

  const handleEditTicket = () => {
    fetchTickets();
    setEditTicket(null);
    toast.success("Support ticket updated successfully");
  };

  const handleAssignTicket = () => {
    fetchTickets();
    setAssignTicket(null);
    toast.success("Support ticket assigned successfully");
  };

  const handleCompleteTicket = async (
    ticket: SupportTicket,
    status: "resolved" | "closed"
  ) => {
    try {
      await completeSupportTicket(ticket.id, { status });
      fetchTickets();
      toast.success(`Ticket ${status} successfully`);
    } catch (error) {
      toast.error(`Failed to ${status} ticket`);
    }
  };

  const handleDeleteTicket = async (ticketId: string) => {
    try {
      await deleteSupportTicket(ticketId);
      fetchTickets();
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
          <div className="font-medium">{row.getValue("title")}</div>
          <div className="text-sm text-muted-foreground">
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
              <DropdownMenuItem onClick={() => setAssignTicket(ticket)}>
                <UserPlus className="mr-2 h-4 w-4" />
                Assign Ticket
              </DropdownMenuItem>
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
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setDeleteTicket(ticket)}
                className="text-destructive"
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

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <p className="mt-2 text-muted-foreground">
              Loading support tickets...
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Support Tickets
            </h1>
            <p className="text-muted-foreground">
              Manage customer support tickets and track their resolution
              progress.
            </p>
          </div>
          <Button onClick={() => setIsAddDialogOpen(true)} className="w-fit">
            <Plus className="mr-2 h-4 w-4" />
            Create Ticket
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Tickets
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summary.total_tickets}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">
                {summary.pending_tickets}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">In Progress</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">
                {summary.inprogress_tickets}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                High Priority
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {summary.high_priority_tickets}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filter */}
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center space-x-2">
                <Search className="h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search tickets..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="max-w-sm"
                />
              </div>
              <div className="flex gap-2">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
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
                  onValueChange={setPriorityFilter}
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
            <DataTable columns={columns} data={filteredTickets} />
          </CardContent>
        </Card>
      </div>

      {/* Dialogs */}
      <AddSupportTicketDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        onSuccess={handleAddTicket}
      />

      <ViewSupportTicketDialog
        ticket={viewTicket}
        open={!!viewTicket}
        onOpenChange={(open) => !open && setViewTicket(null)}
      />

      <EditSupportTicketDialog
        ticket={editTicket}
        open={!!editTicket}
        onOpenChange={(open) => !open && setEditTicket(null)}
        onSuccess={handleEditTicket}
      />

      <AssignTicketDialog
        ticket={assignTicket}
        open={!!assignTicket}
        onOpenChange={(open) => !open && setAssignTicket(null)}
        onSuccess={handleAssignTicket}
      />

      <DeleteConfirmDialog
        item={deleteTicket}
        itemType="support ticket"
        open={!!deleteTicket}
        onOpenChange={(open) => !open && setDeleteTicket(null)}
        onConfirm={() => deleteTicket && handleDeleteTicket(deleteTicket.id)}
      />
    </div>
  );
}
