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
  CheckCircle,
  X,
  Clock,
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { FCRTicket } from "../types/complaint.types";
import { format } from "date-fns";

const statusColors = {
  pending: "bg-orange-100 text-orange-800 border-orange-200",
  inprogress: "bg-blue-100 text-blue-800 border-blue-200",
  resolved: "bg-green-100 text-green-800 border-green-200",
  closed: "bg-gray-100 text-gray-800 border-gray-200",
};

const priorityColors = {
  low: "bg-green-100 text-green-800 border-green-200",
  medium: "bg-yellow-100 text-yellow-800 border-yellow-200",
  high: "bg-red-100 text-red-800 border-red-200",
};

interface ViewFCRDialogProps {
  ticket: FCRTicket | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ViewFCRDialog({
  ticket,
  open,
  onOpenChange,
}: ViewFCRDialogProps) {
  if (!ticket) return null;

  // Calculate resolution time if resolved
  const resolutionTimeDisplay = ticket.resolution_time_minutes
    ? `${ticket.resolution_time_minutes} minute${ticket.resolution_time_minutes !== 1 ? "s" : ""}`
    : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-3xl overflow-hidden p-0">
        <DialogHeader className="p-6 pb-4 border-b">
          <DialogTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-muted-foreground" />
              <span>FCR Ticket #{ticket.ticket_number}</span>
            </div>
            <Badge className="bg-blue-500 text-white">First Contact Resolution</Badge>
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="max-h-[calc(90vh-120px)]">
          <div className="p-6 space-y-6">
            {/* Title and Badges */}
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
                      priorityColors[ticket.priority as keyof typeof priorityColors]
                    }`}
                  >
                    {ticket.priority} Priority
                  </Badge>
                  {ticket.support_category && (
                    <Badge variant="outline" className="border-gray-300">
                      <Tag className="h-4 w-4 mr-1" />
                      {typeof ticket.support_category === "string"
                        ? ticket.support_category
                        : ticket.support_category.category_name}
                    </Badge>
                  )}
                  {resolutionTimeDisplay && (
                    <Badge className="bg-green-100 text-green-800 border-green-200">
                      <CheckCircle className="h-4 w-4 mr-1" />
                      Resolved in {resolutionTimeDisplay}
                    </Badge>
                  )}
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
                {ticket.customer_email && (
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">{ticket.customer_email}</span>
                  </div>
                )}
              </div>
            </div>

            <Separator className="bg-gray-200" />

            {/* Assignment Info */}
            {(ticket.assign_to || ticket.assign_by) && (
              <>
                <div className="space-y-4">
                  <h4 className="font-medium text-base">Assignment</h4>
                  <div className="grid gap-2 text-sm text-muted-foreground">
                    {ticket.assign_to && (
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        <span>
                          <span className="font-medium">Assigned to:</span>{" "}
                          {ticket.assign_to.name || ticket.assign_to.email || "N/A"}
                        </span>
                      </div>
                    )}
                    {ticket.assign_by && (
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        <span>
                          <span className="font-medium">Assigned by:</span>{" "}
                          {ticket.assign_by.name || ticket.assign_by.email || "N/A"}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
                <Separator className="bg-gray-200" />
              </>
            )}

            {/* Description */}
            <div className="space-y-2">
              <h4 className="font-medium text-base">Description</h4>
              <div className="text-sm text-muted-foreground leading-relaxed bg-muted p-4 rounded-md shadow-sm">
                {ticket.description}
              </div>
            </div>

            {/* Resolution Notes (if resolved) */}
            {ticket.resolution_notes && (
              <>
                <Separator className="bg-gray-200" />
                <div className="space-y-2">
                  <h4 className="font-medium text-base">Resolution Notes</h4>
                  <div className="text-sm text-muted-foreground leading-relaxed bg-green-50 p-4 rounded-md shadow-sm">
                    {ticket.resolution_notes}
                  </div>
                </div>
              </>
            )}

            {/* Customer Satisfaction */}
            {ticket.customer_satisfied !== undefined && (
              <>
                <Separator className="bg-gray-200" />
                <div className="space-y-2">
                  <h4 className="font-medium text-base">Customer Satisfaction</h4>
                  <div className="flex items-center gap-2">
                    <Badge className={ticket.customer_satisfied ? "bg-green-500 text-white" : "bg-red-500 text-white"}>
                      {ticket.customer_satisfied ? (
                        <>
                          <CheckCircle className="h-4 w-4 mr-1" />
                          Satisfied
                        </>
                      ) : (
                        <>
                          <X className="h-4 w-4 mr-1" />
                          Not Satisfied
                        </>
                      )}
                    </Badge>
                  </div>
                  {ticket.customer_feedback && (
                    <div className="text-sm text-muted-foreground leading-relaxed bg-muted p-4 rounded-md shadow-sm mt-2">
                      {ticket.customer_feedback}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* Attachments */}
            {ticket.attachments && ticket.attachments.length > 0 && (
              <>
                <Separator className="bg-gray-200" />
                <div className="space-y-2">
                  <h4 className="font-medium text-base flex items-center gap-2">
                    <Paperclip className="h-4 w-4" />
                    Attachments ({ticket.attachments.length})
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {ticket.attachments.map((path, index) => (
                      <a
                        key={index}
                        href={`${process.env.NEXT_PUBLIC_BUCKET_URL}${path}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-blue-600 hover:underline"
                      >
                        Attachment {index + 1}
                      </a>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Notes */}
            {ticket.notes && (
              <>
                <Separator className="bg-gray-200" />
                <div className="space-y-2">
                  <h4 className="font-medium text-base">Internal Notes</h4>
                  <div className="text-sm text-muted-foreground leading-relaxed bg-yellow-50 p-4 rounded-md shadow-sm">
                    {ticket.notes}
                  </div>
                </div>
              </>
            )}

            {/* Timestamps */}
            <Separator className="bg-gray-200" />
            <div className="space-y-2">
              <h4 className="font-medium text-base">Timestamps</h4>
              <div className="grid grid-cols-1 gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  <span>
                    <span className="font-medium">Created:</span>{" "}
                    {format(new Date(ticket.created_at), "PPp")}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  <span>
                    <span className="font-medium">Updated:</span>{" "}
                    {format(new Date(ticket.updated_at), "PPp")}
                  </span>
                </div>
                {ticket.fcr_resolved_at && (
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <span>
                      <span className="font-medium">Resolved:</span>{" "}
                      {format(new Date(ticket.fcr_resolved_at), "PPp")}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
