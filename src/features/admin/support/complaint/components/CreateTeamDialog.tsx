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
import { toast } from "sonner";
import { Users } from "lucide-react";
import { createComplaintTeam } from "../lib/api/complaintApi";
import { AdminSelector } from "./AdminSelector";

interface CreateTeamDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function CreateTeamDialog({
  open,
  onOpenChange,
  onSuccess,
}: CreateTeamDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    code: "",
    description: "",
    specialization: "general",
    team_leader: "",
    is_active: true,
    // SLA config (optional)
    response_time_hours: 24,
    resolution_time_hours_low: 48,
    resolution_time_hours_medium: 24,
    resolution_time_hours_high: 12,
    resolution_time_hours_critical: 4,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast.error("Team name is required");
      return;
    }
    if (!formData.code.trim()) {
      toast.error("Team code is required");
      return;
    }

    setIsSubmitting(true);
    try {
      // Transform field names to match API expectations
      const teamData = {
        team_name: formData.name,
        team_code: formData.code,
        team_description: formData.description || undefined,
        team_specialization: formData.specialization,
        team_leader: formData.team_leader || undefined,
        status: formData.is_active ? "active" : "inactive",
        sla_config: {
          critical_hours: formData.resolution_time_hours_critical,
          urgent_hours: formData.resolution_time_hours_high,
          normal_hours: formData.resolution_time_hours_low,
        },
      };

      const result = await createComplaintTeam(teamData);
      toast.success(result.message);
      onSuccess?.();
      onOpenChange(false);
      // Reset form
      setFormData({
        name: "",
        code: "",
        description: "",
        specialization: "general",
        team_leader: "",
        is_active: true,
        response_time_hours: 24,
        resolution_time_hours_low: 48,
        resolution_time_hours_medium: 24,
        resolution_time_hours_high: 12,
        resolution_time_hours_critical: 4,
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create team");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-2xl overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-blue-600" />
            Create New Team
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="font-medium text-sm text-muted-foreground">
              Basic Information
            </h3>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="team_name">Team Name *</Label>
                <Input
                  id="team_name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="Billing Support Team"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="team_code">Team Code *</Label>
                <Input
                  id="team_code"
                  value={formData.code}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      code: e.target.value.toUpperCase().replace(/\s/g, "_"),
                    })
                  }
                  placeholder="BILLING"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description (Optional)</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Team handles billing-related complaints..."
                rows={2}
              />
            </div>
          </div>

          {/* Team Configuration */}
          <div className="space-y-4">
            <h3 className="font-medium text-sm text-muted-foreground">
              Team Configuration
            </h3>
            <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="specialization">Specialization</Label>
                <Select
                  value={formData.specialization}
                  onValueChange={(value) =>
                    setFormData({ ...formData, specialization: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="general">General</SelectItem>
                    <SelectItem value="billing">Billing</SelectItem>
                    <SelectItem value="technical">Technical</SelectItem>
                    <SelectItem value="shipping">Shipping</SelectItem>
                    <SelectItem value="product">Product</SelectItem>
                    <SelectItem value="service">Service</SelectItem>
                  </SelectContent>
                </Select>
              </div>
             
            </div>
            <div className="space-y-2">
              <Label htmlFor="team_leader">Team Leader (Optional)</Label>
              <AdminSelector
                value={formData.team_leader}
                onChange={(value) =>
                  setFormData({ ...formData, team_leader: value })
                }
                placeholder="Select team leader"
              />
            </div>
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
                Team is active
              </label>
            </div>
          </div>

          {/* SLA Configuration */}
          <div className="space-y-4">
            <h3 className="font-medium text-sm text-muted-foreground">
              SLA Configuration (Optional)
            </h3>
            <div className="space-y-2">
              <Label htmlFor="response_time">Response Time (Hours)</Label>
              <Input
                id="response_time"
                type="number"
                value={formData.response_time_hours}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    response_time_hours: parseInt(e.target.value) || 0,
                  })
                }
                placeholder="24"
                className="w-full"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 xs:grid-cols-2 sm:grid-cols-4">
              <div className="space-y-2">
                <Label htmlFor="res_low" className="text-xs whitespace-nowrap">Normal (Hours)</Label>
                <Input
                  id="res_low"
                  type="number"
                  value={formData.resolution_time_hours_low}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      resolution_time_hours_low: parseInt(e.target.value) || 0,
                    })
                  }
                  placeholder="48"
                  className="w-full text-sm"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="res_medium" className="text-xs whitespace-nowrap">Urgent (Hours)</Label>
                <Input
                  id="res_medium"
                  type="number"
                  value={formData.resolution_time_hours_high}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      resolution_time_hours_high: parseInt(e.target.value) || 0,
                    })
                  }
                  placeholder="12"
                  className="w-full text-sm"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="res_high" className="text-xs whitespace-nowrap">Critical (Hours)</Label>
                <Input
                  id="res_critical"
                  type="number"
                  value={formData.resolution_time_hours_critical}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      resolution_time_hours_critical: parseInt(e.target.value) || 0,
                    })
                  }
                  placeholder="4"
                  className="w-full text-sm"
                />
              </div>
            </div>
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
              {isSubmitting ? "Creating..." : "Create Team"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
