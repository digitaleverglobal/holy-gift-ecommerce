"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Copy,
  Check,
  Calendar,
  User,
  Phone,
  Mail,
  FileText,
  Paperclip,
} from "lucide-react";
import { toast } from "sonner";

type SupportCategory = {
  _id: string;
  category_name: string;
  description: string;
  status: "active" | "inactive";
};

type SupportTicket = {
  _id: string;
  ticket_number: string;
  support_category: string;
  subject: string;
  customer_name: string;
  customer_number: string;
  customer_email: string;
  description: string;
  attachments: string[];
  status: "pending" | "inprogress" | "resolved" | "closed";
  priority: "low" | "medium" | "high";
  created_by: string;
  assign_by: string | null;
  assign_to: string | null;
  completed_by: string | null;
  created_at: string;
  updated_at: string;
};

interface ViewSupportTicketDialogProps {
  ticket: SupportTicket;
  categories: SupportCategory[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ViewSupportTicketDialog({
  ticket,
  categories,
  open,
  onOpenChange,
}: ViewSupportTicketDialogProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const copyToClipboard = async (text: string, fieldName: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldName);
      setTimeout(() => setCopiedField(null), 2000);
      toast.success(`${fieldName} copied to clipboard`);
    } catch (error) {
      toast.error(`Failed to copy ${fieldName}`);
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Ticket Details - {ticket.ticket_number}
          </DialogTitle>
          <DialogDescription>
            View complete support ticket information
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Header Info */}
          <div className="flex flex-wrap items-center gap-4">
            <Badge className={getStatusColor(ticket.status)}>
              {ticket.status}
            </Badge>
            <Badge className={getPriorityColor(ticket.priority)}>
              {ticket.priority} priority
            </Badge>
            <Badge variant="outline">
              {getCategoryName(ticket.support_category)}
            </Badge>
          </div>

          {/* Subject */}
          <div className="space-y-2">
            <h3 className="text-lg font-semibold">{ticket.subject}</h3>
          </div>

          <Separator />

          {/* Customer Information */}
          <div className="space-y-4">
            <h4 className="font-medium flex items-center gap-2">
              <User className="h-4 w-4" />
              Customer Information
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-sm font-medium text-muted-foreground">
                  Name
                </label>
                <div className="flex items-center gap-2">
                  <span
                    className="cursor-pointer hover:text-primary"
                    onClick={() =>
                      copyToClipboard(ticket.customer_name, "Customer Name")
                    }
                  >
                    {ticket.customer_name}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-4 w-4 p-0 cursor-pointer"
                    onClick={() =>
                      copyToClipboard(ticket.customer_name, "Customer Name")
                    }
                  >
                    {copiedField === "name" ? (
                      <Check className="h-3 w-3 text-green-600" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </Button>
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                  <Phone className="h-3 w-3" />
                  Phone
                </label>
                <div className="flex items-center gap-2">
                  <span
                    className="cursor-pointer hover:text-primary"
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
                    {copiedField === "number" ? (
                      <Check className="h-3 w-3 text-green-600" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </Button>
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                  <Mail className="h-3 w-3" />
                  Email
                </label>
                <div className="flex items-center gap-2">
                  <span
                    className="cursor-pointer hover:text-primary"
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
                    {copiedField === "email" ? (
                      <Check className="h-3 w-3 text-green-600" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </div>

          <Separator />

          {/* Description */}
          <div className="space-y-2">
            <h4 className="font-medium">Description</h4>
            <div className="bg-muted/50 rounded-lg p-4">
              <p className="text-sm whitespace-pre-wrap">
                {ticket.description}
              </p>
            </div>
          </div>

          {/* Attachments */}
          {ticket.attachments.length > 0 && (
            <>
              <Separator />
              <div className="space-y-4">
                <h4 className="font-medium flex items-center gap-2">
                  <Paperclip className="h-4 w-4" />
                  Attachments ({ticket.attachments.length})
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {ticket.attachments.map((attachment, index) => (
                    <div
                      key={index}
                      className="relative group rounded-lg overflow-hidden border"
                    >
                      <div className="aspect-square">
                        <img
                          src={attachment || "/placeholder.svg"}
                          alt={`Attachment ${index + 1}`}
                          className="w-full h-full object-cover cursor-pointer"
                          onClick={() => window.open(attachment, "_blank")}
                        />
                      </div>
                      <div
                        className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors cursor-pointer"
                        onClick={() => window.open(attachment, "_blank")}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          <Separator />

          {/* Timestamps */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              <span>
                Created: {new Date(ticket.created_at).toLocaleString()}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              <span>
                Updated: {new Date(ticket.updated_at).toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
