"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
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
import { MessageSquare } from "lucide-react";
import type { CreateComplaintForm } from "../types/complaint.types";
import { createFCR } from "../lib/api/complaintApi";

interface CreateFCRDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function CreateFCRDialog({
  open,
  onOpenChange,
  onSuccess,
}: CreateFCRDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingCategories, setIsLoadingCategories] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [formData, setFormData] = useState<CreateComplaintForm>({
    customer_name: "",
    customer_number: "",
    customer_email: "",
    order_invoice_id: "",
    title: "",
    description: "",
    support_category: "",
    priority: "medium",
    sla_priority: "normal",
    complaint_team: "",
    attachments: [],
  });

  useEffect(() => {
    if (open) {
      loadCategories();
      // Reset form
      setFormData({
        customer_name: "",
        customer_number: "",
        customer_email: "",
        order_invoice_id: "",
        title: "",
        description: "",
        support_category: "",
        priority: "medium",
        sla_priority: "normal",
        complaint_team: "",
        attachments: [],
      });
    }
  }, [open]);

  const loadCategories = async () => {
    setIsLoadingCategories(true);
    try {
      const response = await fetch("/api/admin/support-ticket-categories");
      if (!response.ok) {
        throw new Error("Failed to fetch categories");
      }
      const result = await response.json();
      // Handle various response structures
      const categoriesArray = Array.isArray(result)
        ? result
        : result?.data?.support_ticket_categories ||
          result?.support_ticket_categories ||
          result?.data ||
          [];
      // Ensure each category has a proper id field
      const normalizedCategories = categoriesArray.map((cat: any) => ({
        ...cat,
        id: cat._id || cat.id,
      }));
      setCategories(normalizedCategories);
    } catch (error) {
      console.error("Failed to load categories:", error);
      toast.error("Failed to load categories");
      setCategories([]);
    } finally {
      setIsLoadingCategories(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formData.customer_name.trim()) {
      toast.error("Customer name is required");
      return;
    }
    if (!formData.customer_number.trim()) {
      toast.error("Customer phone number is required");
      return;
    }
    if (!formData.title.trim()) {
      toast.error("Title is required");
      return;
    }
    if (!formData.description.trim()) {
      toast.error("Description is required");
      return;
    }
    if (!formData.support_category) {
      toast.error("Category is required");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await createFCR(formData);
      toast.success("FCR ticket created successfully");
      onSuccess?.();
      onOpenChange(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to create FCR ticket",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-lg overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-blue-600" />
            Create FCR Ticket
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Customer Information */}
          <div className="space-y-3">
            <h3 className="font-medium text-sm text-muted-foreground">
              Customer Information
            </h3>
            <div className="grid gap-3">
              <div className="space-y-2">
                <Label htmlFor="fcr_customer_name">Customer Name *</Label>
                <Input
                  id="fcr_customer_name"
                  value={formData.customer_name}
                  onChange={(e) =>
                    setFormData({ ...formData, customer_name: e.target.value })
                  }
                  placeholder="John Doe"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="fcr_customer_number">Phone Number *</Label>
                <Input
                  id="fcr_customer_number"
                  value={formData.customer_number}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      customer_number: e.target.value,
                    })
                  }
                  placeholder="+1234567890"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="fcr_order_invoice_id">
                  Order Invoice ID (Optional)
                </Label>
                <Input
                  id="fcr_order_invoice_id"
                  value={formData.order_invoice_id || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      order_invoice_id: e.target.value,
                    })
                  }
                  placeholder="Enter invoice ID when related to an order"
                />
              </div>
            </div>
          </div>

          {/* FCR Details */}
          <div className="space-y-3">
            <h3 className="font-medium text-sm text-muted-foreground">
              Ticket Details
            </h3>
            <div className="space-y-2">
              <Label htmlFor="fcr_title">Title *</Label>
              <Input
                id="fcr_title"
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                placeholder="Brief description of the issue"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fcr_description">Description *</Label>
              <Textarea
                id="fcr_description"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Detailed description of the issue..."
                rows={3}
                required
              />
            </div>
          </div>

          {/* Category and Priority */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="fcr_category">Category *</Label>
              <Select
                value={formData.support_category}
                onValueChange={(value) =>
                  setFormData({ ...formData, support_category: value })
                }
                disabled={isLoadingCategories}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      isLoadingCategories
                        ? "Loading categories..."
                        : "Select category"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {isLoadingCategories ? (
                    <SelectItem value="loading" disabled>
                      Loading categories...
                    </SelectItem>
                  ) : categories.length === 0 ? (
                    <SelectItem value="none" disabled>
                      No categories available
                    </SelectItem>
                  ) : (
                    categories.map((category) => {
                      const categoryId = category.id || category._id;
                      return (
                        <SelectItem key={categoryId} value={categoryId}>
                          {category.category_name}
                        </SelectItem>
                      );
                    })
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="fcr_priority">Priority *</Label>
              <Select
                value={formData.priority}
                onValueChange={(value) =>
                  setFormData({ ...formData, priority: value as any })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Creating..." : "Create FCR Ticket"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
