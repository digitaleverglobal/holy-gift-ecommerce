"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, User, Clock, FileText } from "lucide-react";
import type { Complaint } from "../types/complaint.types";

interface EscalationHistoryEntry {
  escalated_at: string;
  from_level: number;
  to_level: number;
  escalated_by: string;
  escalated_by_name: string;
  escalated_to: string;
  escalated_to_name: string;
  reason: string;
  sla_hours_remaining?: number;
}

interface EscalationTimelineProps {
  complaintId?: string;
  complaint?: Complaint;
}

export function EscalationTimeline({ complaintId, complaint }: EscalationTimelineProps) {
  const [escalationHistory, setEscalationHistory] = useState<EscalationHistoryEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (complaintId || complaint?._id) {
      loadEscalationHistory();
    }
  }, [complaintId, complaint?._id]);

  const loadEscalationHistory = async () => {
    setIsLoading(true);
    try {
      const id = complaintId || complaint?._id;
      const response = await fetch(`/api/admin/complaints/${id}/escalation-history`);
      if (response.ok) {
        const data = await response.json();
        setEscalationHistory(data.data?.escalations || []);
      }
    } catch (error) {
      console.error("Failed to load escalation history:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const getLevelLabel = (level: number): string => {
    if (level === 0) return "Not Escalated";
    const labels = ["", "Team Lead", "Manager", "Director"];
    return labels[level] || `Level ${level}`;
  };

  const getLevelBadgeVariant = (level: number): "default" | "destructive" | "outline" => {
    if (level === 0) return "outline";
    if (level === 1) return "outline";
    if (level === 2) return "default";
    if (level === 3) return "destructive";
    return "outline";
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  if (isLoading) {
    return (
      <Card className="p-4">
        <div className="text-sm text-muted-foreground">Loading escalation history...</div>
      </Card>
    );
  }

  if (escalationHistory.length === 0) {
    return (
      <Card className="p-4">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <AlertTriangle className="h-4 w-4" />
          <span>No escalation history for this complaint</span>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-4">
      <h3 className="font-semibold mb-4 flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 text-orange-500" />
        Escalation History
      </h3>
      <div className="space-y-4">
        {escalationHistory.map((entry, index) => (
          <div key={index} className="relative pl-6 pb-4 border-l-2 border-orange-200 last:pb-0">
            {/* Timeline dot */}
            <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-orange-500 border-2 border-white" />

            <div className="space-y-2">
              {/* Level badges */}
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant={getLevelBadgeVariant(entry.from_level)}>
                  {getLevelLabel(entry.from_level)}
                </Badge>
                <span className="text-muted-foreground">→</span>
                <Badge variant={getLevelBadgeVariant(entry.to_level)}>
                  {getLevelLabel(entry.to_level)}
                </Badge>
                <span className="text-xs text-muted-foreground ml-auto">
                  {formatDate(entry.escalated_at)}
                </span>
              </div>

              {/* Escalated by */}
              <div className="flex items-center gap-2 text-sm">
                <User className="h-3 w-3 text-muted-foreground" />
                <span className="text-muted-foreground">Escalated by:</span>
                <span className="font-medium">{entry.escalated_by_name}</span>
              </div>

              {/* Escalated to */}
              <div className="flex items-center gap-2 text-sm">
                <User className="h-3 w-3 text-green-600" />
                <span className="text-muted-foreground">Escalated to:</span>
                <span className="font-medium">{entry.escalated_to_name}</span>
              </div>

              {/* Reason */}
              {entry.reason && (
                <div className="flex items-start gap-2 text-sm">
                  <FileText className="h-3 w-3 text-muted-foreground mt-0.5" />
                  <div className="flex-1">
                    <span className="text-muted-foreground">Reason: </span>
                    <span className="text-foreground">{entry.reason}</span>
                  </div>
                </div>
              )}

              {/* SLA info */}
              {entry.sla_hours_remaining !== undefined && (
                <div className="flex items-center gap-2 text-sm">
                  <Clock className="h-3 w-3 text-orange-500" />
                  <span className="text-muted-foreground">SLA remaining:</span>
                  <span className="font-medium">
                    {entry.sla_hours_remaining.toFixed(1)} hours
                  </span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Current level indicator */}
      {complaint?.escalation_level !== undefined && (
        <div className="mt-4 pt-4 border-t">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Current Escalation Level:</span>
            <Badge variant={getLevelBadgeVariant(complaint.escalation_level)}>
              {getLevelLabel(complaint.escalation_level)}
            </Badge>
          </div>
        </div>
      )}
    </Card>
  );
}
