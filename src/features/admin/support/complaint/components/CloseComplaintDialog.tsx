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
import { toast } from "sonner";
import type { Complaint, CloseComplaintForm } from "../types/complaint.types";
import { closeComplaint } from "../lib/api/complaintApi";

interface CloseComplaintDialogProps {
  ticket: Complaint | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function CloseComplaintDialog({
  ticket,
  open,
  onOpenChange,
  onSuccess,
}: CloseComplaintDialogProps) {
  const [formData, setFormData] = useState<CloseComplaintForm>({
    closing_notes: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket) return;

    // Check if ticket can be closed (must be resolved first)
    if (ticket.status === "pending" || ticket.status === "inprogress") {
      toast.error(
        "Cannot close this ticket. You must resolve it first.",
        {
          description: "Please click the 'Resolve' button before closing.",
        }
      );
      return;
    }

    // Check if already closed
    if (ticket.status === "closed") {
      toast.error("This ticket is already closed.");
      return;
    }

    if (!formData.closing_notes.trim()) {
      toast.error("Closing notes are required");
      return;
    }

    setIsSubmitting(true);
    try {
      await closeComplaint(ticket._id, formData);
      toast.success("Complaint closed successfully");
      onSuccess?.();
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to close complaint");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Close Complaint #{ticket?.ticket_number}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="closing_notes">Closing Notes *</Label>
            <Textarea
              id="closing_notes"
              placeholder="Explain why this complaint is being closed..."
              value={formData.closing_notes}
              onChange={(e) =>
                setFormData({ ...formData, closing_notes: e.target.value })
              }
              rows={4}
              required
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
              {isSubmitting ? "Closing..." : "Close Complaint"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
