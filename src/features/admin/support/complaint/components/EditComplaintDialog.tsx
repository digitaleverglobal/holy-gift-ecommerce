"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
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
import type { Complaint, UpdateComplaintForm } from "../types/complaint.types";
import { updateComplaint } from "../lib/api/complaintApi";

interface EditComplaintDialogProps {
  ticket: Complaint | null;
  teams?: Array<{ _id: string; team_name: string; team_code?: string }>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

interface Category {
  id: string;
  category_name: string;
}

type FormState = Required<
  Pick<
    UpdateComplaintForm,
    | "customer_name"
    | "customer_number"
    | "customer_email"
    | "order_invoice_id"
    | "title"
    | "description"
    | "support_category"
    | "complaint_team"
  >
> &
  Pick<UpdateComplaintForm, "status" | "priority" | "sla_priority">;

const OPEN_STATUSES = ["pending", "inprogress"];
const EMAIL_RE = /^\S+@\S+\.\S+$/;

function refId(value: unknown): string {
  if (!value) return "";
  if (typeof value === "string") return value;
  const ref = value as { _id?: unknown; id?: unknown };
  return String(ref._id ?? ref.id ?? "");
}

function formFromTicket(ticket: Complaint): FormState {
  return {
    customer_name: ticket.customer_name ?? "",
    customer_number: ticket.customer_number ?? "",
    customer_email: ticket.customer_email ?? "",
    order_invoice_id: ticket.order_invoice_id ?? "",
    title: ticket.title ?? "",
    description: ticket.description ?? "",
    support_category: refId(ticket.support_category),
    complaint_team: refId(ticket.complaint_team),
    status: ticket.status,
    priority: ticket.priority,
    sla_priority: ticket.sla_priority,
  };
}

export function EditComplaintDialog({
  ticket,
  teams = [],
  open,
  onOpenChange,
  onSuccess,
}: EditComplaintDialogProps) {
  const initial = useMemo(() => (ticket ? formFromTicket(ticket) : null), [ticket]);
  const [formData, setFormData] = useState<FormState | null>(initial);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Start from the ticket every time the dialog opens
  useEffect(() => {
    if (open) setFormData(initial);
  }, [open, initial]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setIsLoadingCategories(true);
    fetch("/api/admin/support-ticket-categories")
      .then((response) => {
        if (!response.ok) throw new Error("Failed to fetch categories");
        return response.json();
      })
      .then((result) => {
        if (cancelled) return;
        const list = Array.isArray(result)
          ? result
          : result?.data?.support_ticket_categories ||
            result?.support_ticket_categories ||
            result?.data ||
            [];
        setCategories(
          (Array.isArray(list) ? list : []).map((c: any) => ({
            id: String(c._id || c.id),
            category_name: c.category_name,
          }))
        );
      })
      .catch(() => !cancelled && toast.error("Failed to load categories"))
      .finally(() => !cancelled && setIsLoadingCategories(false));
    return () => {
      cancelled = true;
    };
  }, [open]);

  // The ticket's own category/team stay selectable even when the lists don't
  // include them (inactive, or beyond the first page)
  const categoryOptions = useMemo(() => {
    const currentId = refId(ticket?.support_category);
    const currentName = ticket?.support_category?.category_name;
    if (!currentId || categories.some((c) => c.id === currentId)) return categories;
    return [{ id: currentId, category_name: currentName || "Current category" }, ...categories];
  }, [categories, ticket]);

  const teamOptions = useMemo(() => {
    const currentId = refId(ticket?.complaint_team);
    if (!currentId || teams.some((t) => t._id === currentId)) return teams;
    return [
      {
        _id: currentId,
        team_name: ticket?.complaint_team?.team_name || "Current team",
        team_code: ticket?.complaint_team?.team_code,
      },
      ...teams,
    ];
  }, [teams, ticket]);

  // Only the fields that differ from the ticket are sent
  const changes = useMemo<UpdateComplaintForm>(() => {
    if (!formData || !initial) return {};
    const diff: Record<string, unknown> = {};
    for (const key of Object.keys(formData) as Array<keyof FormState>) {
      const next = typeof formData[key] === "string" ? (formData[key] as string).trim() : formData[key];
      const prev = typeof initial[key] === "string" ? (initial[key] as string).trim() : initial[key];
      if (next !== prev) diff[key] = next;
    }
    return diff as UpdateComplaintForm;
  }, [formData, initial]);

  const hasChanges = Object.keys(changes).length > 0;
  const isOpenTicket = OPEN_STATUSES.includes(ticket?.status ?? "");
  const teamChanged = changes.complaint_team !== undefined;

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setFormData((prev) => (prev ? { ...prev, [key]: value } : prev));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket || !formData) return;

    if (!formData.customer_name.trim()) return void toast.error("Customer name is required");
    if (!formData.customer_number.trim()) return void toast.error("Customer phone number is required");
    if (formData.customer_email.trim() && !EMAIL_RE.test(formData.customer_email.trim())) {
      return void toast.error("Enter a valid email address");
    }
    if (!formData.title.trim()) return void toast.error("Title is required");
    if (!formData.description.trim()) return void toast.error("Description is required");
    if (!formData.support_category) return void toast.error("Category is required");
    if (!hasChanges) return void onOpenChange(false);

    setIsSubmitting(true);
    try {
      await updateComplaint(ticket._id || ticket.id, changes);
      toast.success("Complaint updated successfully");
      onSuccess?.();
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update complaint");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent className="max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-2xl overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle>Edit Complaint #{ticket?.ticket_number}</DialogTitle>
          <DialogDescription>
            Update the customer, complaint details, and handling settings.
          </DialogDescription>
        </DialogHeader>

        {formData && (
          <form onSubmit={handleSubmit} className="space-y-6">
            <fieldset disabled={isSubmitting} className="space-y-6">
              {/* Customer */}
              <section className="space-y-3">
                <h3 className="text-sm font-medium text-muted-foreground">
                  Customer Information
                </h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="edit_customer_name">Customer Name *</Label>
                    <Input
                      id="edit_customer_name"
                      value={formData.customer_name}
                      maxLength={100}
                      onChange={(e) => update("customer_name", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit_customer_number">Phone Number *</Label>
                    <Input
                      id="edit_customer_number"
                      value={formData.customer_number}
                      maxLength={20}
                      inputMode="tel"
                      onChange={(e) => update("customer_number", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit_customer_email">Email</Label>
                    <Input
                      id="edit_customer_email"
                      type="email"
                      value={formData.customer_email}
                      onChange={(e) => update("customer_email", e.target.value)}
                      placeholder="Optional"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit_order_invoice_id">Order Invoice ID</Label>
                    <Input
                      id="edit_order_invoice_id"
                      value={formData.order_invoice_id}
                      maxLength={64}
                      onChange={(e) => update("order_invoice_id", e.target.value)}
                      placeholder="Optional; clear to unlink the order"
                    />
                  </div>
                </div>
              </section>

              {/* Details */}
              <section className="space-y-3">
                <h3 className="text-sm font-medium text-muted-foreground">
                  Complaint Details
                </h3>
                <div className="space-y-2">
                  <Label htmlFor="edit_title">Title *</Label>
                  <Input
                    id="edit_title"
                    value={formData.title}
                    maxLength={200}
                    onChange={(e) => update("title", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit_description">Description *</Label>
                  <Textarea
                    id="edit_description"
                    value={formData.description}
                    maxLength={5000}
                    rows={5}
                    onChange={(e) => update("description", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit_category">Category *</Label>
                  <Select
                    value={formData.support_category}
                    onValueChange={(value) => update("support_category", value)}
                  >
                    <SelectTrigger id="edit_category" className="w-full">
                      <SelectValue
                        placeholder={isLoadingCategories ? "Loading categories..." : "Select category"}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {categoryOptions.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.category_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </section>

              {/* Handling */}
              <section className="space-y-3">
                <h3 className="text-sm font-medium text-muted-foreground">Handling</h3>
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="edit_status">Status</Label>
                    {isOpenTicket ? (
                      <Select
                        value={formData.status}
                        onValueChange={(value) => update("status", value as FormState["status"])}
                        disabled={teamChanged}
                      >
                        <SelectTrigger id="edit_status" className="w-full">
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="inprogress">In Progress</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <div className="flex h-9 items-center">
                        <Badge variant="outline" className="capitalize">
                          {ticket?.status}
                        </Badge>
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit_priority">Priority</Label>
                    <Select
                      value={formData.priority}
                      onValueChange={(value) => update("priority", value as FormState["priority"])}
                    >
                      <SelectTrigger id="edit_priority" className="w-full">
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
                    <Label htmlFor="edit_sla_priority">SLA Priority</Label>
                    <Select
                      value={formData.sla_priority}
                      onValueChange={(value) =>
                        update("sla_priority", value as FormState["sla_priority"])
                      }
                    >
                      <SelectTrigger id="edit_sla_priority" className="w-full">
                        <SelectValue placeholder="Select SLA priority" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="normal">Normal</SelectItem>
                        <SelectItem value="urgent">Urgent</SelectItem>
                        <SelectItem value="critical">Critical</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit_team">Team</Label>
                  <Select
                    value={formData.complaint_team}
                    onValueChange={(value) => update("complaint_team", value)}
                  >
                    <SelectTrigger id="edit_team" className="w-full">
                      <SelectValue placeholder="Select team" />
                    </SelectTrigger>
                    <SelectContent>
                      {teamOptions.map((team) => (
                        <SelectItem key={team._id} value={team._id}>
                          {team.team_name}
                          {team.team_code ? ` (${team.team_code})` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {teamChanged && (
                    <p className="text-xs text-amber-600">
                      Moving to another team removes the current agent
                      {isOpenTicket ? " and sets the status to Pending" : ""}.
                    </p>
                  )}
                  {(changes.sla_priority !== undefined || teamChanged) && (
                    <p className="text-xs text-muted-foreground">
                      The SLA deadline is recalculated from when the complaint
                      was raised.
                    </p>
                  )}
                </div>
              </section>
            </fieldset>

            <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting || !hasChanges}>
                {isSubmitting ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
