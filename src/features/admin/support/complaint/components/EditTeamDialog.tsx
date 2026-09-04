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
import { toast } from "sonner";
import { Users } from "lucide-react";
import { updateComplaintTeam } from "../lib/api/complaintApi";
import type { ComplaintTeam } from "../types/complaint.types";
import { AdminSelector } from "./AdminSelector";

interface EditTeamDialogProps {
  team: ComplaintTeam | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function EditTeamDialog({
  team,
  open,
  onOpenChange,
  onSuccess,
}: EditTeamDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    code: "",
    description: "",
    specialization: "general",
    team_leader: "",
    is_active: true,
  });

  useEffect(() => {
    if (team) {
      setFormData({
        name: (team as any).team_name  || "",
        code: (team as any).team_code  || "",
        description: (team as any).team_description  || "",
        specialization: (team as any).team_specialization  || "general",
        team_leader: team.team_leader?._id || "",
        is_active: ((team as any).status === "active"),
      });
    }
  }, [team]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!team) return;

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
      const updateData = {
        team_name: formData.name,
        team_code: formData.code,
        team_description: formData.description || undefined,
        team_specialization: formData.specialization,
        team_leader: formData.team_leader || undefined,
        status: formData.is_active ? "active" : "inactive",
      };

      await updateComplaintTeam(team._id, updateData);
      toast.success("Team updated successfully");
      onSuccess?.();
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update team");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-lg overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-blue-600" />
            Edit Team - {(team as any)?.team_name  || ""}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="edit_name">Team Name *</Label>
            <Input
              id="edit_name"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit_code">Team Code *</Label>
            <Input
              id="edit_code"
              value={formData.code}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  code: e.target.value.toUpperCase().replace(/\s/g, "_"),
                })
              }
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit_description">Description</Label>
            <Textarea
              id="edit_description"
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              rows={2}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="edit_specialization">Specialization</Label>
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
            <div className="space-y-2">
              <Label htmlFor="edit_team_leader">Team Leader</Label>
              <AdminSelector
                value={formData.team_leader}
                onChange={(value) =>
                  setFormData({ ...formData, team_leader: value })
                }
                placeholder="Select team leader"
              />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="edit_is_active"
              checked={formData.is_active}
              onCheckedChange={(checked) =>
                setFormData({ ...formData, is_active: checked as boolean })
              }
            />
            <label
              htmlFor="edit_is_active"
              className="text-sm font-medium leading-none cursor-pointer"
            >
              Team is active
            </label>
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
