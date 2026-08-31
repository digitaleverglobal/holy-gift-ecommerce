"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  AlertTriangle,
  Clock,
  CheckCircle,
  XCircle,
  TrendingUp,
  MessageSquare,
  AlertCircle,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface ComplaintSummaryProps {
  total_complaints?: number;
  open_complaints?: number;
  inprogress_complaints?: number;
  resolved_complaints?: number;
  closed_complaints?: number;
  escalated_complaints?: number;
  sla_breached?: number;
  sla_warnings?: number;
  fcr_converted_to_complaint?: number;
  isLoading?: boolean;
}

export function ComplaintSummary({
  total_complaints = 0,
  open_complaints = 0,
  inprogress_complaints = 0,
  resolved_complaints = 0,
  closed_complaints = 0,
  escalated_complaints = 0,
  sla_breached = 0,
  sla_warnings = 0,
  fcr_converted_to_complaint = 0,
  isLoading = false,
}: ComplaintSummaryProps) {
  const summaryCards = [
    {
      title: "Total Complaints",
      value: total_complaints,
      icon: AlertTriangle,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
      borderColor: "border-blue-200",
    },
    {
      title: "Open",
      value: open_complaints,
      icon: Clock,
      color: "text-yellow-600",
      bgColor: "bg-yellow-50",
      borderColor: "border-yellow-200",
    },
    {
      title: "In Progress",
      value: inprogress_complaints,
      icon: MessageSquare,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
      borderColor: "border-blue-200",
    },
    {
      title: "Resolved",
      value: resolved_complaints,
      icon: CheckCircle,
      color: "text-green-600",
      bgColor: "bg-green-50",
      borderColor: "border-green-200",
    },
    {
      title: "Closed",
      value: closed_complaints,
      icon: XCircle,
      color: "text-gray-600",
      bgColor: "bg-gray-50",
      borderColor: "border-gray-200",
    },
    {
      title: "Escalated",
      value: escalated_complaints,
      icon: TrendingUp,
      color: "text-orange-600",
      bgColor: "bg-orange-50",
      borderColor: "border-orange-200",
    },
    {
      title: "SLA Breached",
      value: sla_breached,
      icon: XCircle,
      color: "text-red-600",
      bgColor: "bg-red-50",
      borderColor: "border-red-200",
    },
    {
      title: "SLA Warnings",
      value: sla_warnings,
      icon: AlertCircle,
      color: "text-amber-600",
      bgColor: "bg-amber-50",
      borderColor: "border-amber-200",
    },
    {
      title: "FCR Converted",
      value: fcr_converted_to_complaint,
      icon: AlertTriangle,
      color: "text-purple-600",
      bgColor: "bg-purple-50",
      borderColor: "border-purple-200",
    },
  ];

  if (isLoading) {
    return (
      <div className="grid gap-2 grid-cols-[repeat(auto-fit,minmax(110px,1fr))]">
        {summaryCards.map((_, i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-4 rounded-full" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-16" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-2 grid-cols-[repeat(auto-fit,minmax(110px,1fr))]">
      {summaryCards.map((card) => {
        const Icon = card.icon;
        return (
          <Card
            key={card.title}
            className={cn(
              "border-2 transition-all hover:shadow-md min-w-0",
              card.borderColor
            )}
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-0 px-2 py-1 gap-1">
              <CardTitle className="text-[10px] font-medium text-muted-foreground truncate flex-1">
                {card.title}
              </CardTitle>

            </CardHeader>
            <CardContent className="px-2 py-0.5">
              <div className="text-sm font-bold">{card.value}</div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

export function ComplaintSummarySkeleton() {
  return <ComplaintSummary isLoading={true} />;
}
