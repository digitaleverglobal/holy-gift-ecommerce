import React from "react";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Clock, User, Activity } from "lucide-react";
import { getFullUrl } from "@/lib/uploadToCloud";

interface ActivityLogItemProps {
  log: {
    _id: string;
    user_id: {
      name: string;
      email: string;
      image?: string;
    };
    action_type: string;
    entity_type: string;
    entity_id: string;
    description: string;
    status: string;
    created_at: string;
  };
}

const ActivityLogItem: React.FC<ActivityLogItemProps> = ({ log }) => {
  const getActionColor = (action: string) => {
    switch (action.toLowerCase()) {
      case "create":
        return "bg-green-100 text-green-800 border-green-200";
      case "update":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "delete":
        return "bg-red-100 text-red-800 border-red-200";
      case "view":
        return "bg-gray-100 text-gray-800 border-gray-200";
      default:
        return "bg-purple-100 text-purple-800 border-purple-200";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "success":
        return "bg-green-500";
      case "failed":
        return "bg-red-500";
      case "pending":
        return "bg-yellow-500";
      default:
        return "bg-gray-500";
    }
  };

  const formatTime = (timestamp: string) => {
    try {
      const date = new Date(timestamp);
      return format(date, "MMM dd, yyyy 'at' HH:mm");
    } catch {
      return "Invalid date";
    }
  };

  const getUserInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="relative flex items-start space-x-4 p-4 hover:bg-gray-50 transition-colors duration-200">
      {/* Timeline Marker and Line */}
      <div className="absolute left-8 top-0 h-full flex flex-col items-center">
        <div className="w-0.5 bg-gray-200 flex-1" />
        <div
          className={`w-3 h-3 rounded-full ${getStatusColor(log.status)} `}
        />
        <div className="w-0.5 bg-gray-200 flex-1" />
      </div>

      {/* Content */}
      <div className="flex items-start space-x-4 pl-12 w-full">
        {/* Avatar */}
        <Avatar className="h-8 w-8">
          <AvatarImage
            src={getFullUrl(log.user_id.image!)}
            alt={log.user_id.name}
          />
          <AvatarFallback className="bg-blue-100 text-blue-800">
            {getUserInitials(log.user_id.name)}
          </AvatarFallback>
        </Avatar>

        {/* Log Details */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center space-x-2">
              <Badge
                variant="outline"
                className={`text-xs font-medium ${getActionColor(
                  log.action_type
                )}`}
              >
                <Activity className="w-3 h-3 mr-1" />
                {log.action_type.toUpperCase()}
              </Badge>
              <span className="text-sm font-medium text-gray-900">
                {log.user_id.name}
              </span>
            </div>
            <div className="flex items-center space-x-1 text-xs text-gray-500">
              <Clock className="w-3 h-3" />
              <span>{formatTime(log.created_at)}</span>
            </div>
          </div>
          <p className="text-sm text-gray-600">{log.description}</p>
        </div>
      </div>
    </div>
  );
};

export default ActivityLogItem;
