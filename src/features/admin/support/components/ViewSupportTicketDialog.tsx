"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  Calendar,
  Tag,
  User,
  Phone,
  Mail,
  FileText,
  Paperclip,
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { SupportTicket } from "../lib/api/support-tickets";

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

interface ViewSupportTicketDialogProps {
  ticket: SupportTicket | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ViewSupportTicketDialog({
  ticket,
  open,
  onOpenChange,
}: ViewSupportTicketDialogProps) {
  if (!ticket) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            {ticket.ticket_number}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Ticket Info */}
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold">{ticket.title}</h3>
              <div className="flex items-center gap-2 mt-2">
                <Badge
                  className={`capitalize ${
                    statusColors[ticket.status as keyof typeof statusColors]
                  }`}
                >
                  {ticket.status}
                </Badge>
                <Badge
                  className={`capitalize ${
                    priorityColors[
                      ticket.priority as keyof typeof priorityColors
                    ]
                  }`}
                >
                  {ticket.priority} Priority
                </Badge>
                <Badge variant="outline">
                  {ticket.support_category.category_name}
                </Badge>
              </div>
            </div>
          </div>

          <Separator />

          {/* Customer Info */}
          <div className="space-y-4">
            <h4 className="font-medium">Customer Information</h4>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{ticket.customer_name}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{ticket.customer_number}</span>
              </div>
              <div className="flex items-center gap-2 md:col-span-2">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{ticket.customer_email}</span>
              </div>
            </div>
          </div>

          <Separator />

          {/* Description */}
          <div className="space-y-2">
            <h4 className="font-medium">Description</h4>
            <div className="text-sm text-muted-foreground leading-relaxed bg-muted p-3 rounded">
              {ticket.description}
            </div>
          </div>

          {/* Attachments */}
          {ticket.attachments && ticket.attachments.length > 0 && (
            <>
              <Separator />
              <div className="space-y-2">
                <h4 className="font-medium flex items-center gap-2">
                  <Paperclip className="h-4 w-4" />
                  Attachments ({ticket.attachments.length})
                </h4>
                <div className="space-y-2">
                  {ticket.attachments.map((url, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-2 p-2 bg-muted rounded"
                    >
                      <Paperclip className="h-4 w-4 text-muted-foreground" />
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-blue-600 hover:underline flex-1 truncate"
                      >
                        {url}
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Assignment Info */}
          {(ticket.assign_to || ticket.assign_by) && (
            <>
              <Separator />
              <div className="space-y-2">
                <h4 className="font-medium">Assignment</h4>
                <div className="text-sm text-muted-foreground space-y-1">
                  {ticket.assign_to && (
                    <div>
                      <span className="font-medium">Assigned to:</span>{" "}
                      {ticket.assign_to}
                    </div>
                  )}
                  {ticket.assign_by && (
                    <div>
                      <span className="font-medium">Assigned by:</span>{" "}
                      {ticket.assign_by}
                    </div>
                  )}
                  {ticket.completed_by && (
                    <div>
                      <span className="font-medium">Completed by:</span>{" "}
                      {ticket.completed_by}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Timestamps */}
          <div className="pt-4 border-t">
            <div className="grid gap-2 text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                <Calendar className="h-3 w-3" />
                <span className="font-medium">Created:</span>{" "}
                {new Date(ticket.created_at).toLocaleString()}
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-3 w-3" />
                <span className="font-medium">Updated:</span>{" "}
                {new Date(ticket.updated_at).toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
