"use client";

import type React from "react";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { SupportAttachmentUpload } from "./SupportAttachmentUpload";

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

interface EditSupportTicketDialogProps {
  ticket: SupportTicket;
  categories: SupportCategory[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (ticket: Partial<SupportTicket>) => void;
}

export function EditSupportTicketDialog({
  ticket,
  categories,
  open,
  onOpenChange,
  onEdit,
}: EditSupportTicketDialogProps) {
  const [formData, setFormData] = useState({
    support_category: "",
    subject: "",
    customer_name: "",
    customer_number: "",
    customer_email: "",
    description: "",
    attachments: [] as string[],
    status: "pending" as "pending" | "inprogress" | "resolved" | "closed",
    priority: "medium" as "low" | "medium" | "high",
  });

  useEffect(() => {
    if (ticket) {
      setFormData({
        support_category: ticket.support_category,
        subject: ticket.subject,
        customer_name: ticket.customer_name,
        customer_number: ticket.customer_number,
        customer_email: ticket.customer_email,
        description: ticket.description,
        attachments: ticket.attachments,
        status: ticket.status,
        priority: ticket.priority,
      });
    }
  }, [ticket]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formData.support_category) {
      toast.error("Please select a support category");
      return;
    }

    if (!formData.subject.trim()) {
      toast.error("Subject is required");
      return;
    }

    if (!formData.customer_name.trim()) {
      toast.error("Customer name is required");
      return;
    }

    if (!formData.customer_number.trim()) {
      toast.error("Customer number is required");
      return;
    }

    if (!formData.customer_email.trim()) {
      toast.error("Customer email is required");
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.customer_email)) {
      toast.error("Invalid email format");
      return;
    }

    if (!formData.description.trim()) {
      toast.error("Description is required");
      return;
    }

    onEdit(formData);
    onOpenChange(false);

    toast.success("Support ticket updated successfully");
  };

  const handleInputChange = (field: keyof typeof formData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Support Ticket</DialogTitle>
          <DialogDescription>
            Update the support ticket information
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="support_category">Category *</Label>
              <Select
                value={formData.support_category}
                onValueChange={(value) =>
                  handleInputChange("support_category", value)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category._id} value={category._id}>
                      {category.category_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="priority">Priority</Label>
              <Select
                value={formData.priority}
                onValueChange={(value: "low" | "medium" | "high") =>
                  handleInputChange("priority", value)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="status">Status</Label>
            <Select
              value={formData.status}
              onValueChange={(
                value: "pending" | "inprogress" | "resolved" | "closed"
              ) => handleInputChange("status", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="inprogress">In Progress</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="subject">Subject *</Label>
            <Input
              id="subject"
              value={formData.subject}
              onChange={(e) => handleInputChange("subject", e.target.value)}
              placeholder="Enter ticket subject"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="customer_name">Customer Name *</Label>
              <Input
                id="customer_name"
                value={formData.customer_name}
                onChange={(e) =>
                  handleInputChange("customer_name", e.target.value)
                }
                placeholder="Enter customer name"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="customer_number">Customer Number *</Label>
              <Input
                id="customer_number"
                value={formData.customer_number}
                onChange={(e) =>
                  handleInputChange("customer_number", e.target.value)
                }
                placeholder="Enter customer number"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="customer_email">Customer Email *</Label>
              <Input
                id="customer_email"
                type="email"
                value={formData.customer_email}
                onChange={(e) =>
                  handleInputChange("customer_email", e.target.value)
                }
                placeholder="Enter customer email"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleInputChange("description", e.target.value)}
              placeholder="Describe the issue or request"
              rows={4}
              required
            />
          </div>

          <div className="space-y-2">
            <Label>Attachments (Max 3 images)</Label>
            <SupportAttachmentUpload
              attachments={formData.attachments}
              onChange={(attachments) =>
                handleInputChange("attachments", attachments)
              }
              maxFiles={3}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Update Ticket</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
