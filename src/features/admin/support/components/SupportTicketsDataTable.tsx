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
  Edit,
  Trash2,
  Eye,
  ArrowUpDown,
  Copy,
  Check,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { ViewSupportTicketDialog } from "./ViewSupportTicketDialog";
import { EditSupportTicketDialog } from "./EditSupportTicketDialog";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";
import { SupportTicket } from "../types/supportType";
import { SupportCategory } from "../types/supportCategoryTypes";
import SupportNoteComponent from "./SupportNoteComponent";

interface SupportTicketsDataTableProps {
  data: SupportTicket[];
  categories: SupportCategory[];
  onEdit: (id: string, ticket: Partial<SupportTicket>) => void;
  onDelete: (id: string) => void;
}

export function SupportTicketsDataTable({
  data,
  categories,
  onEdit,
  onDelete,
}: SupportTicketsDataTableProps) {
  const [viewingTicket, setViewingTicket] = useState<SupportTicket | null>(
    null
  );
  const [editingTicket, setEditingTicket] = useState<SupportTicket | null>(
    null
  );
  const [deletingTicket, setDeletingTicket] = useState<SupportTicket | null>(
    null
  );
  const [copiedField, setCopiedField] = useState<string | null>(null);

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

  const getCategoryName = (categoryId: string) => {
    const category = categories.find((c) => c._id === categoryId);
    return category?.category_name || "Unknown";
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

  const columns: ColumnDef<SupportTicket>[] = [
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
      accessorKey: "subject",
      header: "Subject",
      cell: ({ row }) => (
        <div className="max-w-[200px] truncate font-medium">
          {row.getValue("subject")}
        </div>
      ),
    },
    {
      accessorKey: "customer_name",
      header: "Customer",
      cell: ({ row }) => {
        const ticket = row.original;
        return (
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-medium">{ticket.customer_name}</span>
              <Button
                variant="ghost"
                size="sm"
                className="h-4 w-4 p-0 cursor-pointer"
                onClick={() =>
                  copyToClipboard(ticket.customer_name, "Customer Name")
                }
              >
                {/* {copiedField === `name-${ticket._id}` ? (
                  <Check className="h-3 w-3 text-green-600" />
                ) : (
                  <Copy className="h-3 w-3" />
                )} */}
              </Button>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span
                className="cursor-pointer hover:text-foreground"
                onClick={() =>
                  copyToClipboard(ticket.customer_number, "Customer Number")
                }
              >
                {ticket.customer_number}
              </span>
              <Button
                variant="ghost"
                size="sm"
                className="h-4 w-4 p-0 cursor-pointer"
                onClick={() =>
                  copyToClipboard(ticket.customer_number, "Customer Number")
                }
              >
                {copiedField === `number-${ticket.id}` ? (
                  <Check className="h-3 w-3 text-green-600" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </Button>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span
                className="cursor-pointer hover:text-foreground"
                onClick={() =>
                  copyToClipboard(ticket.customer_email, "Customer Email")
                }
              >
                {ticket.customer_email}
              </span>
              <Button
                variant="ghost"
                size="sm"
                className="h-4 w-4 p-0 cursor-pointer"
                onClick={() =>
                  copyToClipboard(ticket.customer_email, "Customer Email")
                }
              >
                {copiedField === `email-${ticket.id}` ? (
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
      accessorKey: "support_category",
      header: "Category",
      cell: ({ row }) => (
        <Badge variant="outline">
          {getCategoryName(row.getValue("support_category"))}
        </Badge>
      ),
    },
    {
      accessorKey: "assign_to",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer"
          >
            <User className="mr-2 h-4 w-4" />
            Assigned To
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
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
      id: "note",
      header: "Note",
      cell: ({ row }) => {
        const ticket = row.original;
        return <SupportNoteComponent supportId={ticket.id} />;
      },
    },
    {
      id: "actions",
      enableHiding: false,
      cell: ({ row }) => {
        const ticket = row.original;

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
              <DropdownMenuItem
                onClick={() => setEditingTicket(ticket)}
                className="cursor-pointer"
              >
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => onEdit(ticket.id, { status: "pending" })}
                className="cursor-pointer"
              >
                Set Pending
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onEdit(ticket.id, { status: "inprogress" })}
                className="cursor-pointer"
              >
                Set In Progress
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onEdit(ticket.id, { status: "resolved" })}
                className="cursor-pointer"
              >
                Set Resolved
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onEdit(ticket.id, { status: "closed" })}
                className="cursor-pointer"
              >
                Set Closed
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => onEdit(ticket.id, { priority: "low" })}
                className="cursor-pointer"
              >
                Set Low Priority
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onEdit(ticket.id, { priority: "medium" })}
                className="cursor-pointer"
              >
                Set Medium Priority
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onEdit(ticket.id, { priority: "high" })}
                className="cursor-pointer"
              >
                Set High Priority
              </DropdownMenuItem>
              <DropdownMenuSeparator />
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
      <DataTable columns={columns} data={data} />

      {viewingTicket && (
        <ViewSupportTicketDialog
          ticket={viewingTicket}
          // categories={categories}
          open={!!viewingTicket}
          onOpenChange={(open) => !open && setViewingTicket(null)}
        />
      )}

      {editingTicket && (
        <EditSupportTicketDialog
          ticket={editingTicket}
          // categories={categories.filter((c) => c.status === "active")}
          open={!!editingTicket}
          onOpenChange={(open) => !open && setEditingTicket(null)}
          // onEdit={(updatedTicket) => {
          //   onEdit(editingTicket._id, updatedTicket);
          //   setEditingTicket(null);
          // }}
          onSuccess={() => {
            setEditingTicket(null);
          }}
        />
      )}

      {deletingTicket && (
        <DeleteConfirmDialog
          open={!!deletingTicket}
          item={deletingTicket}
          itemType="Support Ticket"
          onOpenChange={(open) => !open && setDeletingTicket(null)}
          onConfirm={() => {
            onDelete(deletingTicket.id);
            setDeletingTicket(null);
          }}
        />
      )}
    </>
  );
}
