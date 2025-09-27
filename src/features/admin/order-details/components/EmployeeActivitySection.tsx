"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Activity,
  User,
  Calendar,
  Edit,
  Eye,
  Trash,
  Settings,
  MessageSquare,
  CreditCard,
  Package,
  Truck,
} from "lucide-react";
import type { EmployeeActivity } from "../types/order-details";

interface EmployeeActivitySectionProps {
  activities: EmployeeActivity[];
}

export function EmployeeActivitySection({
  activities,
}: EmployeeActivitySectionProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getActivityIcon = (action: string) => {
    const actionLower = action.toLowerCase();

    if (actionLower.includes("edit") || actionLower.includes("update")) {
      return <Edit className="h-4 w-4" />;
    }
    if (actionLower.includes("view") || actionLower.includes("access")) {
      return <Eye className="h-4 w-4" />;
    }
    if (actionLower.includes("delete") || actionLower.includes("remove")) {
      return <Trash className="h-4 w-4" />;
    }
    if (actionLower.includes("note") || actionLower.includes("comment")) {
      return <MessageSquare className="h-4 w-4" />;
    }
    if (actionLower.includes("payment")) {
      return <CreditCard className="h-4 w-4" />;
    }
    if (actionLower.includes("status") || actionLower.includes("courier")) {
      return <Package className="h-4 w-4" />;
    }
    if (actionLower.includes("shipping") || actionLower.includes("delivery")) {
      return <Truck className="h-4 w-4" />;
    }
    if (actionLower.includes("setting") || actionLower.includes("config")) {
      return <Settings className="h-4 w-4" />;
    }

    return <Activity className="h-4 w-4" />;
  };

  const getActivityColor = (action: string) => {
    const actionLower = action.toLowerCase();

    if (actionLower.includes("delete") || actionLower.includes("remove")) {
      return "text-red-600 bg-red-50";
    }
    if (actionLower.includes("edit") || actionLower.includes("update")) {
      return "text-blue-600 bg-blue-50";
    }
    if (actionLower.includes("add") || actionLower.includes("create")) {
      return "text-green-600 bg-green-50";
    }
    if (actionLower.includes("view") || actionLower.includes("access")) {
      return "text-gray-600 bg-gray-50";
    }

    return "text-purple-600 bg-purple-50";
  };

  const getActionBadgeColor = (action: string) => {
    const actionLower = action.toLowerCase();

    if (actionLower.includes("delete") || actionLower.includes("remove")) {
      return "bg-red-100 text-red-800";
    }
    if (actionLower.includes("edit") || actionLower.includes("update")) {
      return "bg-blue-100 text-blue-800";
    }
    if (actionLower.includes("add") || actionLower.includes("create")) {
      return "bg-green-100 text-green-800";
    }
    if (actionLower.includes("view") || actionLower.includes("access")) {
      return "bg-gray-100 text-gray-800";
    }

    return "bg-purple-100 text-purple-800";
  };

  // Group activities by date
  const groupedActivities = activities.reduce((groups, activity) => {
    const date = new Date(activity.date).toDateString();
    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date].push(activity);
    return groups;
  }, {} as Record<string, EmployeeActivity[]>);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <Activity className="h-5 w-5" />
          Employee Activity Timeline ({activities.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        {activities.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Activity className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p>No employee activity recorded yet</p>
            <p className="text-sm">Employee actions will appear here</p>
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(groupedActivities)
              .sort(([a], [b]) => new Date(b).getTime() - new Date(a).getTime())
              .map(([date, dayActivities]) => (
                <div key={date} className="space-y-3">
                  {/* Date Header */}
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-gray-900">
                      {new Date(date).toLocaleDateString("en-US", {
                        weekday: "long",
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </h3>
                    <Separator className="flex-1" />
                    <Badge variant="secondary">
                      {dayActivities.length} activities
                    </Badge>
                  </div>

                  {/* Activities for this date */}
                  <div className="space-y-3 pl-4">
                    {dayActivities
                      .sort(
                        (a, b) =>
                          new Date(b.date).getTime() -
                          new Date(a.date).getTime()
                      )
                      .map((activity) => (
                        <div
                          key={activity.id}
                          className="relative flex gap-4 p-4 border border-gray-200 rounded-lg hover:shadow-sm transition-shadow"
                        >
                          {/* Timeline dot and line */}
                          <div className="relative flex flex-col items-center">
                            <div
                              className={`
                              flex items-center justify-center w-10 h-10 rounded-full
                              ${getActivityColor(activity.action)}
                            `}
                            >
                              {getActivityIcon(activity.action)}
                            </div>
                            {/* Timeline line (visible for all but last item) */}
                            <div className="w-0.5 h-6 bg-gray-200 mt-2" />
                          </div>

                          {/* Activity Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex items-center gap-2 flex-wrap">
                                <Badge
                                  className={getActionBadgeColor(
                                    activity.action
                                  )}
                                >
                                  {activity.action}
                                </Badge>
                                <div className="flex items-center gap-1 text-sm text-gray-600">
                                  <User className="h-3 w-3" />
                                  <span className="font-medium">
                                    {activity.employee.name}
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-center gap-1 text-sm text-gray-500">
                                <Calendar className="h-3 w-3" />
                                <span>{formatDate(activity.date)}</span>
                              </div>
                            </div>

                            {/* Show value changes if available */}
                            {(activity.oldValue || activity.newValue) && (
                              <div className="mt-3 p-3 bg-gray-50 rounded-md space-y-2">
                                {activity.oldValue && (
                                  <div className="text-sm">
                                    <span className="font-medium text-gray-700">
                                      Previous:
                                    </span>{" "}
                                    <span className="text-red-600 font-mono">
                                      {activity.oldValue}
                                    </span>
                                  </div>
                                )}
                                {activity.newValue && (
                                  <div className="text-sm">
                                    <span className="font-medium text-gray-700">
                                      Updated to:
                                    </span>{" "}
                                    <span className="text-green-600 font-mono">
                                      {activity.newValue}
                                    </span>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Updated date if different from action date */}
                            {activity.updatedDate !== activity.date && (
                              <div className="mt-2 text-xs text-gray-500">
                                Last updated: {formatDate(activity.updatedDate)}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
