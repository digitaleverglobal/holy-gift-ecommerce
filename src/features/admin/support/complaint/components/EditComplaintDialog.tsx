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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import type { Complaint, UpdateComplaintForm } from "../types/complaint.types";
import { updateComplaint } from "../lib/api/complaintApi";

interface EscalationLevel {
  level: number;
  name: string;
  assigned_to: {
    _id: string;
    name: string;
    email: string;
    role: string;
  } | null;
  email?: string;
  auto_notify_hours?: number;
  sla_response_hours?: number;
}

interface EditComplaintDialogProps {
  ticket: Complaint | null;
  teams?: Array<{ _id: string; team_name: string; team_code?: string }>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function EditComplaintDialog({
  ticket,
  teams = [],
  open,
  onOpenChange,
  onSuccess,
}: EditComplaintDialogProps) {
  const [formData, setFormData] = useState<UpdateComplaintForm>({
    status: ticket?.status,
    priority: ticket?.priority,
    sla_priority: ticket?.sla_priority,
    complaint_team: ticket?.complaint_team?._id,
    escalation_level: ticket?.escalation_level,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [escalationLevels, setEscalationLevels] = useState<EscalationLevel[]>([]);
  const [isLoadingEscalations, setIsLoadingEscalations] = useState(false);
  const [selectedTeamName, setSelectedTeamName] = useState<string>("");

  // Reset form data when ticket changes
  useEffect(() => {
    if (ticket) {
      setFormData({
        status: ticket.status,
        priority: ticket.priority,
        sla_priority: ticket.sla_priority,
        complaint_team: ticket.complaint_team?._id,
        escalation_level: ticket.escalation_level,
      });
    }
  }, [ticket]);

  // Fetch escalation levels when team changes
  useEffect(() => {
    const fetchEscalationLevels = async () => {
      const teamId = formData.complaint_team;

      // Reset escalation levels if no team selected
      if (!teamId || teamId === "none") {
        setEscalationLevels([]);
        setSelectedTeamName("");
        // Reset escalation level to 0 (None) when no team selected
        if (formData.escalation_level !== undefined && formData.escalation_level !== 0) {
          setFormData(prev => ({ ...prev, escalation_level: 0 }));
        }
        return;
      }

      setIsLoadingEscalations(true);
      try {
        const response = await fetch(`/api/admin/complaints/escalation-levels?team_id=${teamId}`);
        const data = await response.json();

        if (data.success && data.data?.levels) {
          setEscalationLevels(data.data.levels);
          setSelectedTeamName(data.data.chain_name || "");

          // Reset escalation level to 0 if current level is not in new team's chain
          const validLevels = data.data.levels.map((l: EscalationLevel) => l.level);
          if (formData.escalation_level !== undefined && !validLevels.includes(formData.escalation_level)) {
            setFormData(prev => ({ ...prev, escalation_level: 0 }));
          }
        } else {
          setEscalationLevels([]);
          setSelectedTeamName("");
          // Reset escalation level to 0 if no chain found
          if (formData.escalation_level !== undefined && formData.escalation_level !== 0) {
            setFormData(prev => ({ ...prev, escalation_level: 0 }));
          }
        }
      } catch (error) {
        console.error("Failed to fetch escalation levels:", error);
        setEscalationLevels([]);
        setSelectedTeamName("");
        // Reset escalation level to 0 on error
        if (formData.escalation_level !== undefined && formData.escalation_level !== 0) {
          setFormData(prev => ({ ...prev, escalation_level: 0 }));
        }
      } finally {
        setIsLoadingEscalations(false);
      }
    };

    fetchEscalationLevels();
  }, [formData.complaint_team]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket) return;

    setIsSubmitting(true);
    try {
      // Convert "none" to undefined for team assignment
      const submitData = {
        ...formData,
        complaint_team: formData.complaint_team === "none" ? undefined : formData.complaint_team,
      };
      await updateComplaint(ticket._id, submitData);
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Complaint #{ticket?.ticket_number}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="status">Status</Label>
            <Select
              value={formData.status}
              onValueChange={(value) =>
                setFormData({ ...formData, status: value as any })
              }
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
            <Label htmlFor="priority">Priority</Label>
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
                <SelectValue placeholder="Select SLA priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="normal">Normal</SelectItem>
                <SelectItem value="urgent">Urgent</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="team">Team</Label>
            <Select
              value={formData.complaint_team}
              onValueChange={(value) =>
                setFormData({ ...formData, complaint_team: value })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select team" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No Team</SelectItem>
                {teams.map((team) => (
                  <SelectItem key={team._id} value={team._id}>
                    {team.team_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="escalation_level">
              Escalation Level
              {selectedTeamName && (
                <span className="text-xs text-muted-foreground ml-2">
                  ({selectedTeamName})
                </span>
              )}
            </Label>
            <Select
              value={formData.escalation_level?.toString()}
              onValueChange={(value) =>
                setFormData({ ...formData, escalation_level: parseInt(value) })
              }
              disabled={isLoadingEscalations || escalationLevels.length === 0}
            >
              <SelectTrigger>
                <SelectValue placeholder={
                  isLoadingEscalations
                    ? "Loading escalation levels..."
                    : escalationLevels.length === 0
                    ? "Select a team first"
                    : "Select escalation level"
                } />
                {isLoadingEscalations && (
                  <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                )}
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">None (No Escalation)</SelectItem>
                {escalationLevels.map((level) => (
                  <SelectItem key={level.level} value={level.level.toString()}>
                    Level {level.level} - {level.name}
                    {level.assigned_to && (
                      <span className="text-muted-foreground text-xs ml-2">
                        ({level.assigned_to.name})
                      </span>
                    )}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {escalationLevels.length > 0 && (
              <p className="text-xs text-muted-foreground">
                Escalation chain configured for this team
              </p>
            )}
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
              {isSubmitting ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
