"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Activity, User, Clock, ChevronDown, ChevronUp } from "lucide-react";
import {
  formatDistanceToNow,
  getActivityIcon,
  getActivityColor,
  getRoleBadgeColor,
  renderActivityMetadata,
} from "../../order-details/utils/employeeActivityUtil";
import { IActivity } from "../../order-details/types/employeeActivityType";

interface EmployeeActivitySectionProps {
  activities: IActivity[];
}

export function CODEmployeeActivitySection({
  activities,
}: EmployeeActivitySectionProps) {
  const [isCollapsed, setIsCollapsed] = useState(true);

  return (
    <Card>
      <CardHeader
        className="cursor-pointer hover:bg-gray-50 transition-colors"
        onClick={() => setIsCollapsed(!isCollapsed)}
      >
        <CardTitle className="text-lg font-semibold text-gray-900 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Employee Activity Timeline ({activities.length})
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-xs">
              {isCollapsed ? "Click to expand" : "Click to collapse"}
            </Badge>
            <div className="transition-transform duration-200 ease-in-out">
              {isCollapsed ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronUp className="h-4 w-4" />
              )}
            </div>
          </div>
        </CardTitle>
      </CardHeader>

      <div
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          isCollapsed ? "max-h-0 opacity-0" : "max-h-[2000px] opacity-100"
        }`}
      >
        <CardContent className="transition-all duration-300 ease-in-out">
          {activities.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Clock className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>No employee activity recorded yet</p>
              <p className="text-sm">Employee actions will appear here</p>
            </div>
          ) : (
            <div className="space-y-4">
              {activities.map((activity, index) => (
                <div
                  key={activity._id}
                  className={`relative transition-all duration-300 ease-in-out ${
                    isCollapsed
                      ? "transform translate-y-2 opacity-0"
                      : "transform translate-y-0 opacity-100"
                  }`}
                  style={{
                    transitionDelay: isCollapsed ? "0ms" : `${index * 50}ms`,
                  }}
                >
                  {index !== activities.length - 1 && (
                    <div className="absolute left-6 top-12 bottom-0 w-0.5 bg-gray-200" />
                  )}

                  <div className="flex gap-4">
                    <div
                      className={`flex-shrink-0 w-12 h-12 rounded-full border-2 flex items-center justify-center ${getActivityColor(
                        activity
                      )}`}
                    >
                      {getActivityIcon(activity)}
                    </div>

                    <div className="flex-1 bg-white border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between gap-4 mb-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <User className="w-4 h-4 text-gray-400" />
                            <span className="font-medium text-gray-900">
                              {activity.user_id.name}
                            </span>
                            <span
                              className={`text-xs px-2 py-0.5 rounded-full font-medium ${getRoleBadgeColor(
                                activity.role
                              )}`}
                            >
                              {activity.role}
                            </span>
                          </div>

                          <p className="text-sm text-gray-700 mb-2">
                            {activity.description}
                          </p>

                          {activity.metadata &&
                            renderActivityMetadata(activity.metadata)}
                        </div>

                        <div className="flex-shrink-0 text-right">
                          <time
                            className="text-xs text-gray-500 block"
                            dateTime={activity.created_at}
                          >
                            {formatDistanceToNow(activity.created_at)}
                          </time>
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full inline-block mt-1 ${
                              activity.status === "success"
                                ? "bg-green-100 text-green-700"
                                : "bg-red-100 text-red-700"
                            }`}
                          >
                            {activity.status}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </div>
    </Card>
  );
}
