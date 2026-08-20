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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Users, User } from "lucide-react";
import { toast } from "sonner";
import type { Complaint, AssignComplaintForm } from "../types/complaint.types";
import { assignComplaint, getAllAdmins, getComplaintTeams } from "../lib/api/complaintApi";

interface AssignComplaintDialogProps {
  ticket: Complaint | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function AssignComplaintDialog({
  ticket,
  open,
  onOpenChange,
  onSuccess,
}: AssignComplaintDialogProps) {
  const [assignType, setAssignType] = useState<"agent" | "team">("agent");
  const [agents, setAgents] = useState<Array<{ _id: string; name: string; email: string }>>([]);
  const [teams, setTeams] = useState<Array<{ _id: string; team_name: string; team_code: string }>>([]);
  const [isLoadingAgents, setIsLoadingAgents] = useState(false);
  const [isLoadingTeams, setIsLoadingTeams] = useState(false);
  const [formData, setFormData] = useState<AssignComplaintForm>({
    assign_to_agent: "",
    assign_to_team: "",
    reassignment_reason: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      loadAgents();
      loadTeams();
    }
  }, [open]);

  const loadAgents = async () => {
    setIsLoadingAgents(true);
    try {
      const data = await getAllAdmins();
      console.log("Loaded agents:", data);
      setAgents(data);
      if (data.length === 0) {
        console.warn("No agents returned from API");
      }
    } catch (error) {
      console.error("loadAgents error:", error);
      toast.error("Failed to load agents");
    } finally {
      setIsLoadingAgents(false);
    }
  };

  const loadTeams = async () => {
    setIsLoadingTeams(true);
    try {
      const data = await getComplaintTeams();
      console.log("Loaded teams:", data);
      setTeams(data);
      if (data.length === 0) {
        console.warn("No teams returned from API");
      }
    } catch (error) {
      console.error("loadTeams error:", error);
      toast.error("Failed to load teams");
    } finally {
      setIsLoadingTeams(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket) return;

    if (assignType === "agent" && !formData.assign_to_agent) {
      toast.error("Please select an agent to assign to");
      return;
    }

    if (assignType === "team" && !formData.assign_to_team) {
      toast.error("Please select a team to assign to");
      return;
    }

    setIsSubmitting(true);
    try {
      const submitData = assignType === "agent"
        ? { assign_to_agent: formData.assign_to_agent, reassignment_reason: formData.reassignment_reason }
        : { assign_to_team: formData.assign_to_team, reassignment_reason: formData.reassignment_reason };

      await assignComplaint(ticket._id, submitData);
      toast.success(`Complaint assigned to ${assignType === "agent" ? "agent" : "team"} successfully`);
      onSuccess?.();
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to assign complaint");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Assign Complaint #{ticket?.ticket_number}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Assignment Type Selection */}
          <div className="space-y-2">
            <Label>Assignment Type *</Label>
            <RadioGroup
              value={assignType}
              onValueChange={(value: "agent" | "team") => {
                setAssignType(value);
                setFormData({ ...formData, assign_to_agent: "", assign_to_team: "" });
              }}
              className="flex flex-col gap-2"
            >
              <div className="flex items-center space-x-2 border rounded-lg p-3 hover:bg-accent cursor-pointer">
                <RadioGroupItem value="agent" id="agent" />
                <Label htmlFor="agent" className="flex items-center gap-2 cursor-pointer flex-1">
                  <User className="h-4 w-4" />
                  <span>Assign to Agent (Specific Person)</span>
                </Label>
              </div>
              <div className="flex items-center space-x-2 border rounded-lg p-3 hover:bg-accent cursor-pointer">
                <RadioGroupItem value="team" id="team" />
                <Label htmlFor="team" className="flex items-center gap-2 cursor-pointer flex-1">
                  <Users className="h-4 w-4" />
                  <span>Assign to Team</span>
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* Agent Selection */}
          {assignType === "agent" && (
            <div className="space-y-2">
              <Label htmlFor="assign_to_agent">Select Agent *</Label>
              {isLoadingAgents ? (
                <div className="text-sm text-muted-foreground">Loading agents...</div>
              ) : (
                <Select
                  value={formData.assign_to_agent}
                  onValueChange={(value) =>
                    setFormData({ ...formData, assign_to_agent: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select an agent" />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.isArray(agents) && agents.map((agent) => (
                      <SelectItem key={agent._id} value={agent._id}>
                        {agent.name} ({agent.email})
                      </SelectItem>
                    ))}
                    {agents.length === 0 && (
                      <div className="px-2 py-1 text-sm text-muted-foreground">
                        No agents available
                      </div>
                    )}
                  </SelectContent>
                </Select>
              )}
            </div>
          )}

          {/* Team Selection */}
          {assignType === "team" && (
            <div className="space-y-2">
              <Label htmlFor="assign_to_team">Select Team *</Label>
              {isLoadingTeams ? (
                <div className="text-sm text-muted-foreground">Loading teams...</div>
              ) : (
                <Select
                  value={formData.assign_to_team}
                  onValueChange={(value) =>
                    setFormData({ ...formData, assign_to_team: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a team" />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.isArray(teams) && teams.map((team) => (
                      <SelectItem key={team._id} value={team._id}>
                        {team.team_name} ({team.team_code})
                      </SelectItem>
                    ))}
                    {teams.length === 0 && (
                      <div className="px-2 py-1 text-sm text-muted-foreground">
                        No teams available
                      </div>
                    )}
                  </SelectContent>
                </Select>
              )}
            </div>
          )}

          {/* Reason */}
          <div className="space-y-2">
            <Label htmlFor="reason">Reason for Assignment (Optional)</Label>
            <Input
              id="reason"
              placeholder="Why are you assigning this complaint?"
              value={formData.reassignment_reason}
              onChange={(e) =>
                setFormData({ ...formData, reassignment_reason: e.target.value })
              }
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
            <Button
              type="submit"
              disabled={isSubmitting || (assignType === "agent" ? isLoadingAgents : isLoadingTeams)}
            >
              {isSubmitting ? "Assigning..." : "Assign Complaint"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
