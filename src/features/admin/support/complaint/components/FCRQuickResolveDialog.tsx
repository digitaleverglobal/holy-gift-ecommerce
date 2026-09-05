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
import { Check, Clock } from "lucide-react";
import type { FCRTicket, FCRResolveForm } from "../types/complaint.types";
import { fcrQuickResolve } from "../lib/api/complaintApi";

interface FCRQuickResolveDialogProps {
  ticket: FCRTicket | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function FCRQuickResolveDialog({
  ticket,
  open,
  onOpenChange,
  onSuccess,
}: FCRQuickResolveDialogProps) {
  const [formData, setFormData] = useState<FCRResolveForm>({
    resolution_notes: "",
    customer_satisfied: true,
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
      const result = await fcrQuickResolve(ticket._id, formData);
      toast.success(
        `FCR resolved in ${result.resolution_time_minutes} minutes`
      );
      onSuccess?.();
      onOpenChange(false);
      // Reset form
      setFormData({
        resolution_notes: "",
        customer_satisfied: true,
        customer_feedback: "",
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to resolve FCR");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-md overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Check className="h-5 w-5 text-green-600" />
            Quick Resolve - FCR #{ticket?.ticket_number}
          </DialogTitle>
        </DialogHeader>

        {ticket && (
          <div className="space-y-4">
            {/* Ticket Info */}
            <div className="bg-muted p-3 rounded-lg">
              <p className="font-medium">{ticket.title}</p>
              <p className="text-sm text-muted-foreground">{ticket.customer_name} - {ticket.customer_number}</p>
            </div>

            {/* Time Tracking */}
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span>
                Created: {new Date(ticket.created_at).toLocaleString()}
              </span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="resolution_notes">Resolution Notes *</Label>
                <Textarea
                  id="resolution_notes"
                  placeholder="How was this issue resolved?"
                  value={formData.resolution_notes}
                  onChange={(e) =>
                    setFormData({ ...formData, resolution_notes: e.target.value })
                  }
                  rows={3}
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
                      setFormData({
                        ...formData,
                        customer_satisfied: checked as boolean,
                      })
                    }
                  />
                  <label
                    htmlFor="customer_satisfied"
                    className="text-sm font-medium leading-none cursor-pointer"
                  >
                    Customer is satisfied with the resolution
                  </label>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="customer_feedback">Customer Feedback (Optional)</Label>
                <Textarea
                  id="customer_feedback"
                  placeholder="Any feedback from the customer..."
                  value={formData.customer_feedback}
                  onChange={(e) =>
                    setFormData({ ...formData, customer_feedback: e.target.value })
                  }
                  rows={2}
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
                  {isSubmitting ? "Resolving..." : "Quick Resolve"}
                </Button>
              </DialogFooter>
            </form>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
