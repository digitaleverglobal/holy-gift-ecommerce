import { Badge } from "@/components/ui/badge";
import { Clock, CheckCircle, XCircle } from "lucide-react";

interface RequestStatusBadgeProps {
  status: "pending" | "approved" | "rejected";
  size?: "sm" | "md" | "lg";
}

export function RequestStatusBadge({
  status,
  size = "sm",
}: RequestStatusBadgeProps) {
  const sizeClasses = {
    sm: "text-xs",
    md: "text-sm",
    lg: "text-base",
  };

  const sizeIconClass = {
    sm: "h-3 w-3",
    md: "h-4 w-4",
    lg: "h-5 w-5",
  };

  const statusConfig = {
    pending: {
      variant: "secondary" as const,
      className: "bg-amber-100 text-amber-800 border-amber-200",
      icon: Clock,
      label: "Pending",
    },
    approved: {
      variant: "default" as const,
      className: "bg-green-100 text-green-800 border-green-200",
      icon: CheckCircle,
      label: "Approved",
    },
    rejected: {
      variant: "destructive" as const,
      className: "bg-red-100 text-red-800 border-red-200",
      icon: XCircle,
      label: "Rejected",
    },
  };

  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <Badge
      variant={config.variant}
      className={`${sizeClasses[size]} ${config.className} flex items-center gap-1.5 px-2.5 py-1`}
    >
      <Icon className={sizeIconClass[size]} />
      <span>{config.label}</span>
    </Badge>
  );
}
