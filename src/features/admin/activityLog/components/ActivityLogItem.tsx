import React from "react";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Clock, User, Activity } from "lucide-react";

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
    switch (action) {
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
    switch (status) {
      case "success":
        return "bg-green-100 text-green-800";
      case "failed":
        return "bg-red-100 text-red-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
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
    <div className="flex items-start space-x-4 p-4 border-b border-gray-100 hover:bg-gray-50 transition-colors duration-200">
      <Avatar className="h-10 w-10 flex-shrink-0">
        <AvatarImage src={log.user_id.image} alt={log.user_id.name} />
        <AvatarFallback className="bg-blue-100 text-blue-600 font-medium">
          {getUserInitials(log.user_id.name)}
        </AvatarFallback>
      </Avatar>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center space-x-2">
            <h4 className="text-sm font-medium text-gray-900 truncate">
              {log.user_id.name}
            </h4>
            <Badge
              variant="outline"
              className={`text-xs font-medium ${getActionColor(
                log.action_type
              )}`}
            >
              <Activity className="w-3 h-3 mr-1" />
              {log.action_type}
            </Badge>
          </div>
          <Badge
            variant="outline"
            className={`text-xs font-medium ${getStatusColor(log.status)}`}
          >
            {log.status}
          </Badge>
        </div>

        <p className="text-sm text-gray-600 mb-2 leading-relaxed">
          {log.description}
        </p>

        <div className="flex items-center space-x-4 text-xs text-gray-500">
          <div className="flex items-center space-x-1">
            <User className="w-3 h-3" />
            <span>{log.user_id.email}</span>
          </div>
          <div className="flex items-center space-x-1">
            <Clock className="w-3 h-3" />
            <span>{formatTime(log.created_at)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ActivityLogItem;
