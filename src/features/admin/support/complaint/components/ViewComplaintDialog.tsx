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
  AlertTriangle,
  Clock,
  TrendingUp,
  Check,
  X,
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Complaint } from "../types/complaint.types";
import { format } from "date-fns";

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

const slaPriorityColors = {
  critical: "bg-red-600 text-white",
  urgent: "bg-orange-500 text-white",
  normal: "bg-blue-500 text-white",
};

const escalationLabels: Record<number, string> = {
  0: "None",
  1: "Level 1 - Team Lead",
  2: "Level 2 - Manager",
  3: "Level 3 - Director",
};

interface ViewComplaintDialogProps {
  ticket: Complaint | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ViewComplaintDialog({
  ticket,
  open,
  onOpenChange,
}: ViewComplaintDialogProps) {
  if (!ticket) return null;

  const warningLevel = ticket.sla_warning_level ?? 0;
  const slaStatus = ticket.sla_breach_at
    ? { status: "Breached", color: "bg-red-600 text-white" }
    : warningLevel >= 3
    ? { status: "Critical Warning", color: "bg-orange-500 text-white" }
    : warningLevel >= 2
    ? { status: "Warning", color: "bg-yellow-500 text-white" }
    : warningLevel >= 1
    ? { status: "Tracking", color: "bg-blue-100 text-blue-800" }
    : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-3xl overflow-hidden p-0">
        <DialogHeader className="p-6 pb-4 border-b">
          <DialogTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-muted-foreground" />
              <span>Complaint #{ticket.ticket_number}</span>
            </div>
            {ticket.ticket_type === "complaint" && (
              <Badge className="bg-purple-500 text-white">Complaint</Badge>
            )}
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
                  {ticket.sla_priority && (
                    <Badge
                      className={`capitalize ${
                        slaPriorityColors[
                          ticket.sla_priority as keyof typeof slaPriorityColors
                        ]
                      }`}
                    >
                      SLA: {ticket.sla_priority}
                    </Badge>
                  )}
                  {ticket.complaint_team && (
                    <Badge variant="outline" className="border-gray-300">
                      <Tag className="h-4 w-4 mr-1" />
                      {ticket.complaint_team.team_name}
                    </Badge>
                  )}
                  {slaStatus && (
                    <Badge className={slaStatus.color}>
                      {slaStatus.status === "Breached" ? (
                        <AlertTriangle className="h-4 w-4 mr-1" />
                      ) : (
                        <Clock className="h-4 w-4 mr-1" />
                      )}
                      {slaStatus.status}
                    </Badge>
                  )}
                  {ticket.escalation_level && ticket.escalation_level > 0 && (
                    <Badge className="bg-purple-500 text-white">
                      <TrendingUp className="h-4 w-4 mr-1" />
                      {escalationLabels[ticket.escalation_level]}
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

            {/* SLA Information */}
            {(ticket.sla_deadline || ticket.sla_response_deadline || ticket.sla_breach_at) && (
              <>
                <div className="space-y-4">
                  <h4 className="font-medium text-base">SLA Tracking</h4>
                  <div className="grid gap-2 text-sm text-muted-foreground">
                    {ticket.sla_response_deadline && (
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        <span>
                          <span className="font-medium">Response Deadline:</span>{" "}
                          {format(new Date(ticket.sla_response_deadline), "PPp")}
                        </span>
                      </div>
                    )}
                    {ticket.sla_deadline && (
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        <span>
                          <span className="font-medium">Resolution Deadline:</span>{" "}
                          {format(new Date(ticket.sla_deadline), "PPp")}
                        </span>
                      </div>
                    )}
                    {ticket.sla_breach_at && (
                      <div className="flex items-center gap-2 text-red-600">
                        <AlertTriangle className="h-4 w-4" />
                        <span>
                          <span className="font-medium">Breached at:</span>{" "}
                          {format(new Date(ticket.sla_breach_at), "PPp")}
                        </span>
                      </div>
                    )}
                    {ticket.first_response_at && (
                      <div className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-green-600" />
                        <span>
                          <span className="font-medium">First Response:</span>{" "}
                          {format(new Date(ticket.first_response_at), "PPp")}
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

            {/* Resolution Notes */}
            {ticket.resolution_notes && (
              <>
                <Separator className="bg-gray-200" />
                <div className="space-y-2">
                  <h4 className="font-medium text-base">Resolution Notes</h4>
                  <div className="text-sm text-muted-foreground leading-relaxed bg-green-50 p-4 rounded-md shadow-sm">
                    {ticket.resolution_notes}
                  </div>
                  {ticket.resolved_by && (
                    <div className="text-xs text-muted-foreground">
                      Resolved by: {ticket.resolved_by.name} on{" "}
                      {ticket.resolved_at && format(new Date(ticket.resolved_at), "PPp")}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* Close Reason */}
            {ticket.close_reason && (
              <>
                <Separator className="bg-gray-200" />
                <div className="space-y-2">
                  <h4 className="font-medium text-base">Close Reason</h4>
                  <div className="text-sm text-muted-foreground leading-relaxed bg-gray-50 p-4 rounded-md shadow-sm">
                    {ticket.close_reason}
                  </div>
                  {ticket.closed_by && (
                    <div className="text-xs text-muted-foreground">
                      Closed by: {ticket.closed_by.name} on{" "}
                      {ticket.closed_at && format(new Date(ticket.closed_at), "PPp")}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* Customer Feedback */}
            {ticket.customer_feedback && (
              <>
                <Separator className="bg-gray-200" />
                <div className="space-y-2">
                  <h4 className="font-medium text-base">Customer Feedback</h4>
                  <div className="flex items-center gap-2 mb-2">
                    {ticket.customer_satisfied !== undefined && (
                      <Badge className={ticket.customer_satisfied ? "bg-green-500 text-white" : "bg-red-500 text-white"}>
                        {ticket.customer_satisfied ? (
                          <>
                            <Check className="h-4 w-4 mr-1" />
                            Satisfied
                          </>
                        ) : (
                          <>
                            <X className="h-4 w-4 mr-1" />
                            Not Satisfied
                          </>
                        )}
                      </Badge>
                    )}
                  </div>
                  <div className="text-sm text-muted-foreground leading-relaxed bg-muted p-4 rounded-md shadow-sm">
                    {ticket.customer_feedback}
                  </div>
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

            {/* Reassignment History */}
            {ticket.reassignment_history && ticket.reassignment_history.length > 0 && (
              <>
                <Separator className="bg-gray-200" />
                <div className="space-y-2">
                  <h4 className="font-medium text-base">Reassignment History</h4>
                  <div className="space-y-2">
                    {ticket.reassignment_history.map((reassign, index) => (
                      <div key={index} className="text-sm bg-muted p-3 rounded-md">
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="font-medium">
                              Reassigned at {format(new Date(reassign.reassigned_at), "PPp")}
                            </div>
                            <div className="text-muted-foreground text-xs mt-1">
                              Reason: {reassign.reason || "No reason provided"}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Communication Thread */}
            {ticket.communications && ticket.communications.length > 0 && (
              <>
                <Separator className="bg-gray-200" />
                <div className="space-y-2">
                  <h4 className="font-medium text-base">Communication Thread</h4>
                  <div className="space-y-3">
                    {ticket.communications.map((comm, index) => (
                      <div
                        key={index}
                        className={`text-sm p-3 rounded-md ${
                          comm.is_internal
                            ? "bg-yellow-50 border border-yellow-200"
                            : "bg-blue-50 border border-blue-200"
                        }`}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div className="font-medium">
                            {comm.sender_type === "admin" ? "Admin" : "Customer"}
                          </div>
                          <Badge variant="outline" className="text-xs">
                            {comm.is_internal ? "Internal" : "External"}
                          </Badge>
                        </div>
                        <div className="text-muted-foreground">
                          {comm.message}
                        </div>
                        <div className="text-xs text-muted-foreground mt-2">
                          {format(new Date(comm.created_at), "PPp")}
                        </div>
                      </div>
                    ))}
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
              </div>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
