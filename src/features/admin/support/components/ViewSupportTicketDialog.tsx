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
  File,
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { SupportTicket } from "../types/supportType";
import Image from "next/image";

const statusColors = {
  pending: "bg-yellow-500 text-white",
  inprogress: "bg-blue-500 text-white",
  resolved: "bg-green-500 text-white",
  closed: "bg-gray-500 text-white",
};

const priorityColors = {
  low: "bg-green-500 text-white",
  medium: "bg-yellow-500 text-white",
  high: "bg-red-500 text-white",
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
      <DialogContent className="min-w-1/2 max-h-[90vh] overflow-y-auto p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-semibold">
            <FileText className="h-5 w-5 text-muted-foreground" />
            Ticket #{ticket.ticket_number}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Ticket Info */}
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold">{ticket.title}</h3>
              <div className="flex flex-wrap items-center gap-2 mt-2">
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
                <Badge variant="outline" className="border-gray-300">
                  <Tag className="h-4 w-4 mr-1" />
                  {ticket.support_category.category_name}
                </Badge>
              </div>
            </div>
          </div>

          <Separator className="bg-gray-200" />

          {/* Customer Info */}
          <div className="space-y-4">
            <h4 className="font-medium text-base">Customer Information</h4>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{ticket.customer_name}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{ticket.customer_number}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{ticket.customer_email}</span>
              </div>
            </div>
          </div>

          <Separator className="bg-gray-200" />

          {/* Description */}
          <div className="space-y-2">
            <h4 className="font-medium text-base">Description</h4>
            <div className="text-sm text-muted-foreground leading-relaxed bg-muted p-4 rounded-md shadow-sm">
              {ticket.description}
            </div>
          </div>

          {/* Attachments */}
          {ticket.attachments && ticket.attachments.length > 0 && (
            <>
              <Separator className="bg-gray-200" />
              <div className="space-y-2">
                <h4 className="font-medium text-base flex items-center gap-2">
                  <Paperclip className="h-4 w-4" />
                  Attachments ({ticket.attachments.length})
                </h4>
                <div className="flex flex-wrap gap-4">
                  {ticket.attachments.map((url, index) => (
                    <a
                      key={index}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="relative w-32 h-32 block"
                    >
                      {/* {url.match(/\.(jpeg|jpg|png|gif)$/i) ? ( */}
                      <Image
                        src={url}
                        alt={`Attachment ${index + 1}`}
                        width={128}
                        height={128}
                        className="w-full h-full object-cover rounded-md border border-gray-200 hover:opacity-80 transition-opacity"
                      />
                      {/* ) : ( */}
                      {/* <div className="w-full h-full bg-muted rounded-md border border-gray-200 flex items-center justify-center hover:bg-gray-100 transition-colors">
                          <File className="h-8 w-8 text-muted-foreground" />
                        </div>
                      )} */}
                    </a>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Assignment Info */}
          {(ticket.assign_to || ticket.assign_by || ticket.completed_by) && (
            <>
              <Separator className="bg-gray-200" />
              <div className="space-y-2">
                <h4 className="font-medium text-base">Assignment</h4>
                <div className="grid gap-2 text-sm text-muted-foreground">
                  {ticket.assign_to && (
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4" />
                      <span>
                        <span className="font-medium">Assigned to:</span>{" "}
                        {ticket.assign_to?.name ||
                          ticket.assign_to?.email ||
                          "N/A"}
                      </span>
                    </div>
                  )}
                  {ticket.assign_by && (
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4" />
                      <span>
                        <span className="font-medium">Assigned by:</span>{" "}
                        {ticket.assign_by?.name ||
                          ticket.assign_by?.email ||
                          "N/A"}
                      </span>
                    </div>
                  )}
                  {ticket.completed_by && (
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4" />
                      <span>
                        <span className="font-medium">Completed by:</span>{" "}
                        {ticket.completed_by?.name ||
                          ticket.completed_by?.email ||
                          "N/A"}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Timestamps */}
          <Separator className="bg-gray-200" />
          <div className="space-y-2">
            <h4 className="font-medium text-base">Timestamps</h4>
            <div className="grid grid-cols-2 gap-2 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                <span>
                  <span className="font-medium">Created:</span>{" "}
                  {new Date(ticket.created_at).toLocaleString()}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                <span>
                  <span className="font-medium">Updated:</span>{" "}
                  {new Date(ticket.updated_at).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
