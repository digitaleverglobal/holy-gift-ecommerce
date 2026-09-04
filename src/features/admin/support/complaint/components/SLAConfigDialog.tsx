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
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { Clock } from "lucide-react";
import { updateComplaintTeam } from "../lib/api/complaintApi";
import type { ComplaintTeam } from "../types/complaint.types";

interface SLAConfigDialogProps {
  team: ComplaintTeam | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function SLAConfigDialog({
  team,
  open,
  onOpenChange,
  onSuccess,
}: SLAConfigDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    critical_hours: 4,
    urgent_hours: 12,
    normal_hours: 48,
  });

  useEffect(() => {
    if (team) {
      const slaConfig = (team as any).sla_config || {};
      setFormData({
        critical_hours: slaConfig.critical_hours || 4,
        urgent_hours: slaConfig.urgent_hours || 12,
        normal_hours: slaConfig.normal_hours || 48,
      });
    }
  }, [team]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!team) return;

    if (formData.critical_hours < 1 || formData.critical_hours > 168) {
      toast.error("Critical priority time must be between 1 and 168 hours");
      return;
    }
    if (formData.urgent_hours < 1 || formData.urgent_hours > 168) {
      toast.error("Urgent priority time must be between 1 and 168 hours");
      return;
    }
    if (formData.normal_hours < 1 || formData.normal_hours > 168) {
      toast.error("Normal priority time must be between 1 and 168 hours");
      return;
    }

    setIsSubmitting(true);
    try {
      const teamId = (team as any).id || team._id;
      const updateData = {
        sla_config: {
          critical_hours: formData.critical_hours,
          urgent_hours: formData.urgent_hours,
          normal_hours: formData.normal_hours,
        },
      };

      await updateComplaintTeam(teamId, updateData);
      toast.success("SLA configuration updated successfully");
      onSuccess?.();
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update SLA configuration");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getPreset = (preset: "quick" | "standard" | "extended") => {
    switch (preset) {
      case "quick":
        return { critical_hours: 2, urgent_hours: 6, normal_hours: 24 };
      case "standard":
        return { critical_hours: 4, urgent_hours: 12, normal_hours: 48 };
      case "extended":
        return { critical_hours: 8, urgent_hours: 24, normal_hours: 72 };
    }
  };

  const applyPreset = (preset: "quick" | "standard" | "extended") => {
    setFormData(getPreset(preset));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-lg overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 flex-wrap">
            <Clock className="h-5 w-5 text-blue-600 shrink-0" />
            <span className="truncate">
              SLA Configuration - {(team as any)?.team_name || team?.name || ""}
            </span>
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="bg-muted p-4 rounded-lg">
            <Label className="mb-3 block">Quick Presets</Label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => applyPreset("quick")}
                className="w-full h-auto py-3"
              >
                <div className="flex flex-col items-center gap-1">
                  <span>Quick</span>
                  <span className="text-xs text-muted-foreground">2/6/24h</span>
                </div>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => applyPreset("standard")}
                className="w-full h-auto py-3"
              >
                <div className="flex flex-col items-center gap-1">
                  <span>Standard</span>
                  <span className="text-xs text-muted-foreground">4/12/48h</span>
                </div>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => applyPreset("extended")}
                className="w-full h-auto py-3"
              >
                <div className="flex flex-col items-center gap-1">
                  <span>Extended</span>
                  <span className="text-xs text-muted-foreground">8/24/72h</span>
                </div>
              </Button>
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="critical_hours" className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-red-500"></span>
                Critical Priority SLA (hours)
              </Label>
              <Input
                id="critical_hours"
                type="number"
                min="1"
                max="168"
                value={formData.critical_hours}
                onChange={(e) =>
                  setFormData({ ...formData, critical_hours: Number(e.target.value) })
                }
                required
              />
              <p className="text-sm text-muted-foreground">
                Time to respond/resolve critical complaints (e.g., 4 hours)
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="urgent_hours" className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-orange-500"></span>
                Urgent Priority SLA (hours)
              </Label>
              <Input
                id="urgent_hours"
                type="number"
                min="1"
                max="168"
                value={formData.urgent_hours}
                onChange={(e) =>
                  setFormData({ ...formData, urgent_hours: Number(e.target.value) })
                }
                required
              />
              <p className="text-sm text-muted-foreground">
                Time to respond/resolve urgent complaints (e.g., 12 hours)
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="normal_hours" className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-blue-500"></span>
                Normal Priority SLA (hours)
              </Label>
              <Input
                id="normal_hours"
                type="number"
                min="1"
                max="168"
                value={formData.normal_hours}
                onChange={(e) =>
                  setFormData({ ...formData, normal_hours: Number(e.target.value) })
                }
                required
              />
              <p className="text-sm text-muted-foreground">
                Time to respond/resolve normal complaints (e.g., 48 hours)
              </p>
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
              {isSubmitting ? "Saving..." : "Save Configuration"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
