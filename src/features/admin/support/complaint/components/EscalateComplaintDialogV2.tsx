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
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { AlertTriangle, User, Mail, Clock, Info } from "lucide-react";
import type { Complaint, EscalateComplaintForm } from "../types/complaint.types";
import { escalateComplaint } from "../lib/api/complaintApi";

interface EscalationTarget {
  level: number;
  name: string;
  assigned_to: {
    _id: string;
    name: string;
    email: string;
    role: string;
  };
  email: string;
  auto_notify_hours: number;
  sla_response_hours: number;
}

interface EscalateComplaintDialogProps {
  ticket: Complaint | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function EscalateComplaintDialogV2({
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
  const [availableLevels, setAvailableLevels] = useState<EscalationTarget[]>([]);
  const [allLevels, setAllLevels] = useState<EscalationTarget[]>([]);
  const [chainName, setChainName] = useState<string>("");
  const [chainId, setChainId] = useState<string>("");
  const [isLoadingLevels, setIsLoadingLevels] = useState(false);
  const [selectedLevelInfo, setSelectedLevelInfo] = useState<EscalationTarget | null>(null);
  const [hasEscalationChain, setHasEscalationChain] = useState(false);

  // Fetch available escalation levels when dialog opens
  useEffect(() => {
    if (open && ticket?.complaint_team) {
      loadEscalationLevels();
    }
  }, [open, ticket?.complaint_team]);

  // Update selected level info when level changes
  useEffect(() => {
    const level = availableLevels.find(l => l.level === formData.escalation_level);
    setSelectedLevelInfo(level || null);
  }, [formData.escalation_level, availableLevels]);

  const loadEscalationLevels = async () => {
    setIsLoadingLevels(true);
    try {
      // Fetch escalation chain for this team
      // complaint_team can be an object (populated) or string (unpopulated)
      const teamId = typeof ticket?.complaint_team === 'string'
        ? ticket?.complaint_team
        : ticket?.complaint_team?._id;

      // Debug logging
      console.log("[Escalation Dialog] Ticket data:", {
        ticket_id: ticket?._id,
        complaint_team: ticket?.complaint_team,
        teamId,
        current_escalation_level: ticket?.escalation_level,
      });

      if (!teamId) {
        console.warn("[Escalation Dialog] No team_id found, cannot load escalation levels");
        setAvailableLevels([]);
        setIsLoadingLevels(false);
        return;
      }

      const response = await fetch(`/api/admin/complaints/escalation-levels?team_id=${teamId}`);
      if (response.ok) {
        const data = await response.json();
        const levels = data.data?.levels || [];
        const chainName = data.data?.chain_name || "";
        const chainId = data.data?.chain_id || "";
        console.log("[Escalation Dialog] API response levels:", levels);

        // Store all levels and chain info
        setAllLevels(levels);
        setChainName(chainName);
        setChainId(chainId);
        setHasEscalationChain(levels.length > 0);

        // Filter levels higher than current
        const currentLevel = ticket?.escalation_level || 0;
        const filteredLevels = levels.filter((l: EscalationTarget) => l.level > currentLevel);
        console.log("[Escalation Dialog] Filtered levels:", {
          currentLevel,
          filteredLevels: filteredLevels.length,
          levels: filteredLevels
        });

        setAvailableLevels(filteredLevels);

        // Set default to next available level
        if (filteredLevels.length > 0) {
          const nextLevel = filteredLevels
            .sort((a: EscalationTarget, b: EscalationTarget) => a.level - b.level)[0];
          if (nextLevel) {
            setFormData(prev => ({ ...prev, escalation_level: nextLevel.level }));
          }
        }
      } else {
        // No escalation chain configured
        console.log("[Escalation Dialog] API response not OK:", response.status);
        setAllLevels([]);
        setAvailableLevels([]);
        setHasEscalationChain(false);
        setChainName("");
        setChainId("");
      }
    } catch (error) {
      console.error("[Escalation Dialog] Failed to load escalation levels:", error);
      setAllLevels([]);
      setAvailableLevels([]);
      setHasEscalationChain(false);
      setChainName("");
      setChainId("");
    } finally {
      setIsLoadingLevels(false);
    }
  };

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
      toast.success(
        `Complaint escalated to ${selectedLevelInfo?.name || `Level ${formData.escalation_level}`} successfully`
      );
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
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-orange-500" />
            Escalate Complaint #{ticket?.ticket_number}
          </DialogTitle>
        </DialogHeader>

        <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 mb-4">
          <p className="text-sm text-orange-800">
            Escalating this complaint will notify the assigned person and may trigger SLA review.
          </p>
        </div>

        {/* Show escalation info or warning */}
        {isLoadingLevels ? (
          <div className="flex items-center justify-center p-4">
            <div className="text-sm text-muted-foreground">Loading escalation levels...</div>
          </div>
        ) : !hasEscalationChain ? (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
            <div className="flex items-start gap-3">
              <Info className="h-5 w-5 text-yellow-600 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-yellow-800">No Escalation Chain Configured</p>
                <p className="text-sm text-yellow-700 mt-1">
                  This team doesn't have an escalation chain set up. Please configure an escalation chain first to enable proper escalation.
                </p>
              </div>
            </div>
          </div>
        ) : availableLevels.length === 0 ? (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
            <div className="flex items-start gap-3">
              <Info className="h-5 w-5 text-blue-600 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-blue-800">Already at Highest Escalation Level</p>
                <p className="text-sm text-blue-700 mt-1">
                  This complaint is already at Level {currentLevel} ({allLevels.find(l => l.level === currentLevel)?.name || "Current"}),
                  which is the highest configured level for the <strong>"{chainName}"</strong> escalation chain.
                </p>
                {allLevels.length > 0 && (
                  <div className="mt-3 p-3 bg-white rounded border border-blue-100">
                    <p className="text-xs font-medium text-blue-900 mb-2">Configured Escalation Chain:</p>
                    <div className="space-y-1">
                      {allLevels.map((level) => (
                        <div key={level.level} className="flex items-center gap-2 text-xs">
                          <span className={`px-2 py-0.5 rounded ${level.level === currentLevel ? 'bg-blue-100 text-blue-800 font-medium' : 'bg-gray-100 text-gray-600'}`}>
                            Level {level.level}
                          </span>
                          <span className="text-gray-700">{level.name}</span>
                          {level.level === currentLevel && <span className="text-blue-600">(Current)</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Escalation Chain Info */}
            {chainName && (
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                <p className="text-xs text-gray-600">
                  <strong>Escalation Chain:</strong> {chainName}
                </p>
              </div>
            )}

            {/* Current Level */}
            <div className="space-y-2">
              <Label>Current Escalation Level</Label>
              <div className="text-sm text-muted-foreground">
                {currentLevel === 0 ? "Not Escalated" : `Level ${currentLevel} - ${allLevels.find(l => l.level === currentLevel)?.name || "Unknown"}`}
              </div>
            </div>

            {/* Available Levels */}
            {availableLevels.length > 0 && (
              <div className="space-y-2">
                <Label htmlFor="escalation_level">Escalate To *</Label>
                <Select
                  value={formData.escalation_level.toString()}
                  onValueChange={(value) =>
                    setFormData({ ...formData, escalation_level: parseInt(value) })
                  }
                  disabled={isLoadingLevels}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select escalation level" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableLevels.map((level) => (
                      <SelectItem key={level.level} value={level.level.toString()}>
                        Level {level.level} - {level.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Escalation Target Info */}
            {selectedLevelInfo && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-blue-600" />
                  <span className="text-sm font-medium text-blue-900">
                    This escalation will notify:
                  </span>
                </div>
                <div className="pl-6 space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-medium text-blue-800">Name:</span>
                    <span className="text-blue-700">{selectedLevelInfo.assigned_to.name}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="h-3 w-3 text-blue-600" />
                    <span className="font-medium text-blue-800">Email:</span>
                    <span className="text-blue-700">{selectedLevelInfo.email}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="h-3 w-3 text-blue-600" />
                    <span className="font-medium text-blue-800">Expected Response:</span>
                    <span className="text-blue-700">{selectedLevelInfo.sla_response_hours} hours</span>
                  </div>
                </div>
              </div>
            )}

            {/* Reason */}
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

            <DialogFooter className="flex-col sm:flex-row gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="w-full sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || availableLevels.length === 0}
                className="w-full sm:w-auto"
              >
                {isSubmitting ? "Escalating..." : `Escalate to ${selectedLevelInfo?.name || `Level ${formData.escalation_level}`}`}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
