"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import type { Complaint, ResolveComplaintForm } from "../types/complaint.types";
import { resolveComplaint } from "../lib/api/complaintApi";

interface ResolveComplaintDialogProps {
  ticket: Complaint | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function ResolveComplaintDialog({
  ticket,
  open,
  onOpenChange,
  onSuccess,
}: ResolveComplaintDialogProps) {
  const [formData, setFormData] = useState<ResolveComplaintForm>({
    resolution_notes: "",
    customer_satisfied: undefined,
    customer_feedback: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket) return;

    if (!formData.resolution_notes.trim()) {
      toast.error("Resolution notes are required");
      return;
    }

    setIsSubmitting(true);
    try {
      await resolveComplaint(ticket._id, formData);
      toast.success("Complaint resolved successfully");
      onSuccess?.();
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to resolve complaint");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Resolve Complaint #{ticket?.ticket_number}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="resolution_notes">Resolution Notes *</Label>
            <Textarea
              id="resolution_notes"
              placeholder="Describe how the complaint was resolved..."
              value={formData.resolution_notes}
              onChange={(e) =>
                setFormData({ ...formData, resolution_notes: e.target.value })
              }
              rows={4}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="customer_satisfied">Customer Satisfaction</Label>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="customer_satisfied"
                checked={formData.customer_satisfied}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, customer_satisfied: checked as boolean | undefined })
                }
              />
              <label
                htmlFor="customer_satisfied"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
              >
                Customer is satisfied with the resolution
              </label>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="customer_feedback">Customer Feedback (Optional)</Label>
            <Textarea
              id="customer_feedback"
              placeholder="Any additional feedback from the customer..."
              value={formData.customer_feedback}
              onChange={(e) =>
                setFormData({ ...formData, customer_feedback: e.target.value })
              }
              rows={3}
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
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Resolving..." : "Resolve Complaint"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
