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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";
import type { Complaint, EscalateComplaintForm } from "../types/complaint.types";
import { escalateComplaint } from "../lib/api/complaintApi";

interface EscalateComplaintDialogProps {
  ticket: Complaint | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const escalationLevels = [
  { value: 1, label: "Level 1 - Team Lead" },
  { value: 2, label: "Level 2 - Manager" },
  { value: 3, label: "Level 3 - Director" },
];

export function EscalateComplaintDialog({
  ticket,
  open,
  onOpenChange,
  onSuccess,
}: EscalateComplaintDialogProps) {
  const [formData, setFormData] = useState<EscalateComplaintForm>({
    escalation_level: (ticket?.escalation_level || 0) + 1,
    escalation_reason: "",
    escalate_to: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket) return;

    if (!formData.escalation_reason.trim()) {
      toast.error("Reason for escalation is required");
      return;
    }

    setIsSubmitting(true);
    try {
      await escalateComplaint(ticket._id, formData);
      toast.success("Complaint escalated successfully");
      onSuccess?.();
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to escalate complaint");
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentLevel = ticket?.escalation_level || 0;
  const nextLevel = Math.min(currentLevel + 1, 3);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-orange-500" />
            Escalate Complaint #{ticket?.ticket_number}
          </DialogTitle>
        </DialogHeader>

        <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 mb-4">
          <p className="text-sm text-orange-800">
            Escalating this complaint will notify higher-level management and may trigger SLA review.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Current Escalation Level</Label>
            <div className="text-sm text-muted-foreground">
              {currentLevel === 0 ? "Not Escalated" : `Level ${currentLevel}`}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="escalation_level">New Escalation Level *</Label>
            <Select
              value={formData.escalation_level.toString()}
              onValueChange={(value) =>
                setFormData({ ...formData, escalation_level: parseInt(value) })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select escalation level" />
              </SelectTrigger>
              <SelectContent>
                {escalationLevels
                  .filter((level) => level.value > currentLevel)
                  .map((level) => (
                    <SelectItem key={level.value} value={level.value.toString()}>
                      {level.label}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="escalate_to">Escalate To (Optional)</Label>
            <Input
              id="escalate_to"
              placeholder="Email or name of the person to escalate to"
              value={formData.escalate_to}
              onChange={(e) =>
                setFormData({ ...formData, escalate_to: e.target.value })
              }
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="escalation_reason">Reason for Escalation *</Label>
            <Textarea
              id="escalation_reason"
              placeholder="Explain why this complaint needs to be escalated..."
              value={formData.escalation_reason}
              onChange={(e) =>
                setFormData({ ...formData, escalation_reason: e.target.value })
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
              {isSubmitting ? "Escalating..." : "Escalate Complaint"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
