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
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Users, Plus, Trash2, Mail, Clock } from "lucide-react";
import { createEscalationChain, updateEscalationChain, getEscalationChains } from "../lib/api/complaintApi";
import { AdminSelector } from "./AdminSelector";
import type { EscalationChainResponse, CreateEscalationChainForm, UpdateEscalationChainForm, ComplaintTeam } from "../types/complaint.types";

interface EscalationChainDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  editingChain?: EscalationChainResponse | null;
  team?: ComplaintTeam | null; // If provided, pre-select the team
}

const DEFAULT_LEVEL = {
  level: 1,
  name: "",
  assigned_to: "",
  email: "",
  auto_notify_hours: 2,
  sla_response_hours: 4,
};

export function EscalationChainDialog({
  open,
  onOpenChange,
  onSuccess,
  editingChain,
  team,
}: EscalationChainDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [teams, setTeams] = useState<any[]>([]);
  const [isLoadingTeams, setIsLoadingTeams] = useState(false);
  const teamId = team?._id || "";
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    team: teamId || "",
    is_active: true,
    levels: [] as any[],
  });

  // Load teams on mount
  useEffect(() => {
    loadTeams();
  }, []);

  // Set form data when editing
  useEffect(() => {
    if (editingChain) {
      setFormData({
        name: editingChain.name,
        description: editingChain.description || "",
        team: typeof editingChain.team === "string" ? editingChain.team : editingChain.team.id,
        is_active: editingChain.is_active,
        levels: editingChain.levels.map((level) => ({
          level: level.level,
          name: level.name,
          assigned_to: level.assigned_to.id,
          email: level.email,
          auto_notify_hours: level.auto_notify_hours,
          sla_response_hours: level.sla_response_hours,
        })),
      });
    } else {
      // Reset form for new chain - pre-select team if provided
      setFormData({
        name: "",
        description: "",
        team: team?._id || "",
        is_active: true,
        levels: [],
      });
    }
  }, [editingChain, team, open]);

  const loadTeams = async () => {
    setIsLoadingTeams(true);
    try {
      // Import and use getComplaintTeams
      const { getComplaintTeams } = await import("../lib/api/complaintApi");
      const teamsData = await getComplaintTeams();
      setTeams(teamsData);
    } catch (error) {
      console.error("Failed to load teams:", error);
      toast.error("Failed to load teams");
    } finally {
      setIsLoadingTeams(false);
    }
  };

  const addLevel = () => {
    const nextLevel = formData.levels.length + 1;
    setFormData({
      ...formData,
      levels: [
        ...formData.levels,
        {
          ...DEFAULT_LEVEL,
          level: nextLevel,
          name: getNextLevelName(nextLevel),
        },
      ],
    });
  };

  const removeLevel = (index: number) => {
    const newLevels = formData.levels.filter((_, i) => i !== index);
    // Re-number remaining levels
    const renumberedLevels = newLevels.map((level, i) => ({
      ...level,
      level: i + 1,
    }));
    setFormData({ ...formData, levels: renumberedLevels });
  };

  const updateLevel = (index: number, field: string, value: any) => {
    const newLevels = [...formData.levels];
    newLevels[index] = { ...newLevels[index], [field]: value };
    setFormData({ ...formData, levels: newLevels });
  };

  const getNextLevelName = (level: number): string => {
    const names = ["", "Team Lead", "Manager", "Director"];
    return names[level] || `Level ${level}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast.error("Chain name is required");
      return;
    }
    // Only check for team when creating new chain (not when editing)
    if (!editingChain && !formData.team) {
      toast.error("Team is required");
      return;
    }
    if (formData.levels.length === 0) {
      toast.error("At least one escalation level is required");
      return;
    }

    // Validate all levels have required data
    for (const level of formData.levels) {
      if (!level.name.trim()) {
        toast.error(`Level ${level.level} name is required`);
        return;
      }
      if (!level.assigned_to) {
        toast.error(`Level ${level.level} must have an assigned person`);
        return;
      }
      if (!level.email) {
        toast.error(`Level ${level.level} email is required`);
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const chainData = editingChain
        ? ({
            name: formData.name,
            description: formData.description || undefined,
            levels: formData.levels,
            is_active: formData.is_active,
          } as UpdateEscalationChainForm)
        : ({
            name: formData.name,
            description: formData.description || undefined,
            team: formData.team,
            levels: formData.levels,
            is_active: formData.is_active,
          } as CreateEscalationChainForm);

      if (editingChain) {
        await updateEscalationChain(editingChain.id, chainData as UpdateEscalationChainForm);
        toast.success("Escalation chain updated successfully");
      } else {
        await createEscalationChain(chainData as CreateEscalationChainForm);
        toast.success("Escalation chain created successfully");
      }

      onSuccess?.();
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save escalation chain");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-3xl overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-purple-600" />
            {editingChain ? "Edit Escalation Chain" : "Create Escalation Chain"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Chain Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Billing Support Escalation Chain"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description (Optional)</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Escalation path for billing-related complaints..."
                rows={2}
              />
            </div>
          </div>

          {/* Team Selection */}
          {!editingChain && (
            <div className="space-y-2">
              <Label htmlFor="team">Team *</Label>
              {isLoadingTeams ? (
                <div className="text-sm text-muted-foreground">Loading teams...</div>
              ) : teams.length === 0 ? (
                <div className="text-sm text-muted-foreground">No teams available. Please create a team first.</div>
              ) : (
                <Select
                  value={formData.team}
                  onValueChange={(value) => setFormData({ ...formData, team: value })}
                  disabled={!!team}
                >
                  <SelectTrigger id="team">
                    <SelectValue placeholder="Select team" />
                  </SelectTrigger>
                  <SelectContent>
                    {teams.map((team) => (
                      <SelectItem key={team._id} value={team._id}>
                        {team.team_name} ({team.team_code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {team && (
                <p className="text-xs text-muted-foreground">
                  Configuring escalation for: <strong>{team.team_name}</strong>
                </p>
              )}
            </div>
          )}

          {/* Escalation Levels */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label>Escalation Levels *</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addLevel}
                disabled={formData.levels.length >= 3}
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Level
              </Button>
            </div>

            {formData.levels.length === 0 ? (
              <div className="text-center py-8 border-2 border-dashed rounded-lg">
                <Users className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">
                  No escalation levels defined. Click "Add Level" to create the escalation path.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {formData.levels.map((level, index) => (
                  <div key={index} className="border rounded-lg p-4 space-y-3 relative">
                    <div className="flex items-center justify-between">
                      <Badge variant="outline">Level {level.level}</Badge>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeLevel(index)}
                        className="h-8 w-8 p-0"
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>

                    <div className="grid gap-3 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor={`level-${index}-name`}>Level Name *</Label>
                        <Input
                          id={`level-${index}-name`}
                          value={level.name}
                          onChange={(e) => updateLevel(index, "name", e.target.value)}
                          placeholder={getNextLevelName(level.level)}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor={`level-${index}-assigned`}>Assigned To *</Label>
                        <AdminSelector
                          value={level.assigned_to}
                          onChange={(value) => updateLevel(index, "assigned_to", value)}
                          placeholder="Select person"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor={`level-${index}-email`}>Notification Email *</Label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            id={`level-${index}-email`}
                            type="email"
                            value={level.email}
                            onChange={(e) => updateLevel(index, "email", e.target.value)}
                            placeholder="escalation@company.com"
                            className="pl-9"
                            required
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor={`level-${index}-auto-notify`}>Auto-Notify (Hours before SLA)</Label>
                        <div className="relative">
                          <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            id={`level-${index}-auto-notify`}
                            type="number"
                            min="0"
                            max="72"
                            value={level.auto_notify_hours}
                            onChange={(e) => updateLevel(index, "auto_notify_hours", parseInt(e.target.value) || 0)}
                            className="pl-9"
                            placeholder="2"
                          />
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Send automatic notification when SLA has this many hours remaining
                        </p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor={`level-${index}-sla`}>SLA Response (Hours)</Label>
                        <Input
                          id={`level-${index}-sla`}
                          type="number"
                          min="1"
                          max="168"
                          value={level.sla_response_hours}
                          onChange={(e) => updateLevel(index, "sla_response_hours", parseInt(e.target.value) || 4)}
                          placeholder="4"
                        />
                        <p className="text-xs text-muted-foreground">
                          Expected response time for this escalation level
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Active Status */}
          <div className="flex items-center space-x-2">
            <Checkbox
              id="is_active"
              checked={formData.is_active}
              onCheckedChange={(checked) =>
                setFormData({ ...formData, is_active: checked as boolean })
              }
            />
            <label
              htmlFor="is_active"
              className="text-sm font-medium leading-none cursor-pointer"
            >
              Chain is active
            </label>
          </div>

          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} className="w-full sm:w-auto">
              {isSubmitting
                ? "Saving..."
                : editingChain
                ? "Update Chain"
                : "Create Chain"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
