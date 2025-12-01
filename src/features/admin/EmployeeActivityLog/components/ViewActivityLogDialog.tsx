"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  Calendar,
  User,
  Activity,
  Monitor,
  MapPin,
  Globe,
  CheckCircle,
  XCircle,
  Clock,
  Code,
  BadgeInfo,
} from "lucide-react";
import { IEmployeeActivityLog } from "../types/employeeActivity.type";
import { getFullUrl } from "@/lib/uploadToCloud";

interface ViewActivityLogDialogProps {
  log: IEmployeeActivityLog | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ViewActivityLogDialog({
  log,
  open,
  onOpenChange,
}: ViewActivityLogDialogProps) {
  if (!log) return null;

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "success":
        return <CheckCircle className="h-5 w-5 text-green-600" />;
      case "failed":
        return <XCircle className="h-5 w-5 text-red-600" />;
      case "pending":
        return <Clock className="h-5 w-5 text-yellow-600" />;
      default:
        return <Clock className="h-5 w-5 text-gray-600" />;
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "success":
        return "default";
      case "failed":
        return "destructive";
      case "pending":
        return "secondary";
      default:
        return "outline";
    }
  };

  const getActionTypeBadgeColor = (actionType: string) => {
    switch (actionType) {
      case "create":
        return "bg-green-100 text-green-800";
      case "update":
        return "bg-blue-100 text-blue-800";
      case "delete":
        return "bg-red-100 text-red-800";
      case "login":
        return "bg-purple-100 text-purple-800";
      case "view":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-orange-100 text-orange-800";
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case "superadmin":
        return "bg-red-100 text-red-800";
      case "admin":
        return "bg-blue-100 text-blue-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return {
      date: date.toLocaleDateString("en-US", {
        timeZone: "Asia/Dhaka",
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      }),
      time: date
        .toLocaleTimeString("en-US", {
          timeZone: "Asia/Dhaka",
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        })
        .toLowerCase(),
    };
  };

  const createdDate = formatDate(log.created_at);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Activity className="h-5 w-5" />
            <span>Activity Log Details</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* User Information */}
          <div className="space-y-3">
            <h3 className="text-md font-semibold flex items-center space-x-2">
              <User className="h-5 w-5" />
              <span>User Information</span>
            </h3>
            <div className="flex items-center space-x-4 p-4 bg-emerald-50 rounded-lg">
              <Avatar className="h-12 w-12">
                <AvatarImage
                  src={getFullUrl(log.user_id.image!) || "/placeholder.svg"}
                  alt={log.user_id.name || log.user_id.email}
                />
                <AvatarFallback>
                  {(log.user_id.name || log.user_id.email)
                    .charAt(0)
                    .toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="font-medium text-md">
                  {log.user_id.name || "Unknown User"}
                </div>
                <div className="text-sm text-muted-foreground">
                  {log.user_id.email}
                </div>
                <div className="mt-1">
                  <Badge
                    variant="outline"
                    className={getRoleBadgeColor(log.role)}
                  >
                    {log.role}
                  </Badge>
                </div>
              </div>
            </div>
          </div>

          <Separator />

          {/* Activity Information */}
          <div className="space-y-3">
            <h3 className="text-md font-semibold flex items-center space-x-2">
              <BadgeInfo className="h-5 w-5" />
              <span>Activity Information</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className=" flex flex-col gap-1">
                <label className="text-sm font-medium text-muted-foreground">
                  Action Type
                </label>
                <Badge
                  variant="outline"
                  className={`${getActionTypeBadgeColor(
                    log.action_type
                  )} text-sm`}
                >
                  {log.action_type}
                </Badge>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-muted-foreground">
                  Entity Type
                </label>
                <Badge variant="secondary" className="text-sm">
                  {log.entity_type}
                </Badge>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-muted-foreground">
                  Status
                </label>
                <div className="flex items-center space-x-2">
                  {getStatusIcon(log.status)}
                  <Badge
                    variant={getStatusBadgeVariant(log.status)}
                    className="text-sm"
                  >
                    {log.status}
                  </Badge>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">
                Description
              </label>
              <p className="text-sm bg-muted/50 p-3 rounded-lg">
                {log.description}
              </p>
            </div>
          </div>

          <Separator />

          {/* Technical Information */}
          <div className="space-y-3">
            <h3 className="text-md font-semibold flex items-center space-x-2">
              <Monitor className="h-5 w-5" />
              <span>Technical Information</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">
                  IP Address
                </label>
                <div className="flex items-center space-x-2">
                  <Globe className="h-4 w-4 text-muted-foreground" />
                  <code className="text-sm bg-muted px-2 py-1 rounded">
                    {log.ip_address}
                  </code>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">
                  Device Type
                </label>
                <div className="flex items-center space-x-2">
                  <Monitor className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm capitalize">
                    {log.device_info.type === "unknown"
                      ? "Desktop"
                      : log.device_info.type}
                    {log.device_info.brand && ` - ${log.device_info.brand}`}
                    {log.device_info.model && ` ${log.device_info.model}`}
                  </span>
                </div>
              </div>
              {log.location_info &&
                (log.location_info.city || log.location_info.country) && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-muted-foreground">
                      Location
                    </label>
                    <div className="flex items-center space-x-2">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">
                        {[log.location_info.city, log.location_info.country]
                          .filter(Boolean)
                          .join(", ")}
                      </span>
                    </div>
                  </div>
                )}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">
                User Agent
              </label>
              <code className="text-xs bg-muted p-3 rounded-lg block break-all">
                {log.user_agent}
              </code>
            </div>
          </div>

          {/* Metadata */}
          {log.metadata && Object.keys(log.metadata).length > 0 && (
            <>
              <Separator />
              <div className="space-y-3">
                <h3 className="text-md font-semibold flex items-center space-x-2">
                  <Code className="h-5 w-5" />
                  <span>Metadata</span>
                </h3>
                <pre className="text-xs bg-muted p-3 rounded-lg overflow-x-auto">
                  {JSON.stringify(log.metadata, null, 2)}
                </pre>
              </div>
            </>
          )}

          <Separator />

          {/* Timestamps */}
          <div className="space-y-3">
            <h3 className="text-md font-semibold flex items-center space-x-2">
              <Calendar className="h-5 w-5" />
              <span>Date & Time</span>
            </h3>
            <div className="grid grid-cols-1  gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">
                  Created At
                </label>
                <div className="text-sm flex justify-between">
                  <div className="font-medium">{createdDate.date}</div>
                  <div className="text-muted-foreground">
                    {createdDate.time}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
