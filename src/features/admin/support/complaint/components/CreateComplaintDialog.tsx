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
import { Plus, X } from "lucide-react";
import type {
  CreateComplaintForm,
  ComplaintTeam,
} from "../types/complaint.types";
import { getComplaintTeams } from "../lib/api/complaintApi";
import { createComplaint } from "../lib/api/complaintApi";

/** Customer/order fields that can be supplied by the calling page. */
export type CreateComplaintPrefill = Partial<
  Pick<
    CreateComplaintForm,
    "customer_name" | "customer_number" | "customer_email" | "order_invoice_id"
  >
>;

interface CreateComplaintDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  /**
   * Pre-filled customer/order details, e.g. when creating a complaint straight
   * from an order details page where both are already known.
   */
  prefill?: CreateComplaintPrefill;
  /** Makes the pre-filled fields read-only so they can't be re-entered by hand. */
  lockPrefilledFields?: boolean;
}

const EMPTY_FORM: CreateComplaintForm = {
  customer_name: "",
  customer_number: "",
  customer_email: "",
  order_invoice_id: "",
  title: "",
  description: "",
  support_category: "",
  priority: "medium",
  sla_priority: "normal",
  complaint_team: "auto",
  attachments: [],
};

export function CreateComplaintDialog({
  open,
  onOpenChange,
  onSuccess,
  prefill,
  lockPrefilledFields = false,
}: CreateComplaintDialogProps) {
  const [teams, setTeams] = useState<ComplaintTeam[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [isLoadingTeams, setIsLoadingTeams] = useState(false);
  const [isLoadingCategories, setIsLoadingCategories] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<CreateComplaintForm>(EMPTY_FORM);

  // Read as primitives so the reset effect doesn't re-run on every parent render.
  const prefillName = prefill?.customer_name ?? "";
  const prefillNumber = prefill?.customer_number ?? "";
  const prefillEmail = prefill?.customer_email ?? "";
  const prefillInvoiceId = prefill?.order_invoice_id ?? "";

  // A field is only locked when it was actually pre-filled, so a missing email
  // or invoice ID still stays editable.
  const isLocked = (value: string) => lockPrefilledFields && Boolean(value);

  useEffect(() => {
    if (open) {
      loadTeams();
      loadCategories();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    // Reset form, seeded with whatever the caller already knows
    setFormData({
      ...EMPTY_FORM,
      customer_name: prefillName,
      customer_number: prefillNumber,
      customer_email: prefillEmail,
      order_invoice_id: prefillInvoiceId,
    });
  }, [open, prefillName, prefillNumber, prefillEmail, prefillInvoiceId]);

  const loadTeams = async () => {
    setIsLoadingTeams(true);
    try {
      const data = (await getComplaintTeams()) as any;
      // Handle various response structures
      const teamsArray = Array.isArray(data)
        ? data
        : data?.data?.teams || data?.teams || data?.data || [];
      setTeams(teamsArray);
    } catch (error) {
      toast.error("Failed to load teams");
      setTeams([]);
    } finally {
      setIsLoadingTeams(false);
    }
  };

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
        id: cat._id || cat.id, // Use _id from MongoDB, fallback to id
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
      // Handle auto-assign for team
      const submitData = {
        ...formData,
        complaint_team:
          formData.complaint_team === "auto" ? "" : formData.complaint_team,
      };
      const result = await createComplaint(submitData);
      toast.success("Complaint created successfully");
      onSuccess?.();
      onOpenChange(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to create complaint",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-2xl overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle>Create New Complaint</DialogTitle>
          {isLocked(prefillInvoiceId) && (
            <p className="text-sm text-muted-foreground">
              This complaint will be linked to order{" "}
              <span className="font-medium text-foreground">
                {prefillInvoiceId}
              </span>
              {prefillName ? ` for ${prefillName}` : ""}.
            </p>
          )}
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Customer Information */}
          <div className="space-y-4">
            <h3 className="font-medium text-sm text-muted-foreground">
              Customer Information
            </h3>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="customer_name">Customer Name *</Label>
                <Input
                  id="customer_name"
                  value={formData.customer_name}
                  onChange={(e) =>
                    setFormData({ ...formData, customer_name: e.target.value })
                  }
                  placeholder="John Doe"
                  required
                  readOnly={isLocked(prefillName)}
                  className={isLocked(prefillName) ? "bg-muted" : undefined}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="customer_number">Phone Number *</Label>
                <Input
                  id="customer_number"
                  value={formData.customer_number}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      customer_number: e.target.value,
                    })
                  }
                  placeholder="+1234567890"
                  required
                  readOnly={isLocked(prefillNumber)}
                  className={isLocked(prefillNumber) ? "bg-muted" : undefined}
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="customer_email">Email (Optional)</Label>
                <Input
                  id="customer_email"
                  type="email"
                  value={formData.customer_email}
                  onChange={(e) =>
                    setFormData({ ...formData, customer_email: e.target.value })
                  }
                  placeholder="customer@example.com"
                  readOnly={isLocked(prefillEmail)}
                  className={isLocked(prefillEmail) ? "bg-muted" : undefined}
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="order_invoice_id">
                  Order Invoice ID (Optional)
                </Label>
                <Input
                  id="order_invoice_id"
                  value={formData.order_invoice_id || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      order_invoice_id: e.target.value,
                    })
                  }
                  placeholder="Enter the invoice ID if this complaint is against an order"
                  readOnly={isLocked(prefillInvoiceId)}
                  className={
                    isLocked(prefillInvoiceId) ? "bg-muted" : undefined
                  }
                />
              </div>
            </div>
          </div>

          {/* Complaint Details */}
          <div className="space-y-4">
            <h3 className="font-medium text-sm text-muted-foreground">
              Complaint Details
            </h3>
            <div className="space-y-2">
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                placeholder="Brief description of the issue"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Detailed description of the complaint..."
                rows={4}
                required
              />
            </div>
          </div>

          {/* Category and Priority */}
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="support_category">Category *</Label>
              <Select
                value={formData.support_category}
                onValueChange={(value) =>
                  setFormData({ ...formData, support_category: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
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
                    (categories || []).map((category) => {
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
              <Label htmlFor="priority">Priority *</Label>
              <Select
                value={formData.priority}
                onValueChange={(value) =>
                  setFormData({ ...formData, priority: value as any })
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
            <div className="space-y-2">
              <Label htmlFor="sla_priority">SLA Priority</Label>
              <Select
                value={formData.sla_priority}
                onValueChange={(value) =>
                  setFormData({ ...formData, sla_priority: value as any })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="SLA priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Team Assignment */}
          <div className="space-y-2">
            <Label htmlFor="complaint_team">Assign to Team (Optional)</Label>
            <Select
              value={formData.complaint_team}
              onValueChange={(value) =>
                setFormData({ ...formData, complaint_team: value })
              }
              disabled={isLoadingTeams}
            >
              <SelectTrigger>
                <SelectValue placeholder="Auto-assign or select team" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="auto">Auto-assign</SelectItem>
                {teams.map((team: any) => {
                  const teamId = team.id || team._id;
                  const teamName = team.team_name || team.name;
                  const teamCode = team.team_code || team.code;
                  return (
                    <SelectItem key={teamId} value={teamId}>
                      {teamName} ({teamCode})
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          {/* Attachments */}
          <div className="space-y-2">
            <Label>Attachments (Optional)</Label>
            <div className="border-2 border-dashed rounded-lg p-4 text-center">
              <Input
                type="file"
                multiple
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  setFormData({ ...formData, attachments: files });
                }}
                className="hidden"
                id="file-upload"
              />
              <label
                htmlFor="file-upload"
                className="cursor-pointer flex flex-col items-center"
              >
                <Plus className="h-8 w-8 text-muted-foreground mb-2" />
                <span className="text-sm text-muted-foreground">
                  Click to upload files
                </span>
              </label>
              {formData.attachments && formData.attachments.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {formData.attachments.map((file, index) => (
                    <div
                      key={index}
                      className="bg-muted px-2 py-1 rounded text-sm flex items-center gap-2"
                    >
                      {file.name}
                      <button
                        type="button"
                        onClick={() => {
                          const newAttachments = formData.attachments?.filter(
                            (_, i) => i !== index,
                          );
                          setFormData({
                            ...formData,
                            attachments: newAttachments,
                          });
                        }}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Creating..." : "Create Complaint"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
