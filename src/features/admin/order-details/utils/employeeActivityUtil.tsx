import React from "react";
import {
  CreditCard,
  Package,
  Clock,
  FileText,
  CheckCircle,
  Tag,
  ArrowRight,
  Info,
} from "lucide-react";
import { IActivity } from "../types/employeeActivityType";

export const formatDistanceToNow = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return "just now";

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `${diffInMinutes} ${diffInMinutes === 1 ? "minute" : "minutes"} ago`;
  }

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `${diffInHours} ${diffInHours === 1 ? "hour" : "hours"} ago`;
  }

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 30) {
    return `${diffInDays} ${diffInDays === 1 ? "day" : "days"} ago`;
  }

  const diffInMonths = Math.floor(diffInDays / 30);
  if (diffInMonths < 12) {
    return `${diffInMonths} ${diffInMonths === 1 ? "month" : "months"} ago`;
  }

  const diffInYears = Math.floor(diffInMonths / 12);
  return `${diffInYears} ${diffInYears === 1 ? "year" : "years"} ago`;
};

export const getActivityIcon = (activity: IActivity): React.ReactElement => {
  if (activity.metadata?.noteType) {
    return <FileText className="w-5 h-5" />;
  }
  if (activity.metadata?.paymentAmount) {
    return <CreditCard className="w-5 h-5" />;
  }
  if (activity.metadata?.newStatus || activity.metadata?.oldStatus) {
    return <Package className="w-5 h-5" />;
  }
  if (
    activity.metadata?.changes?.order_tag ||
    activity.metadata?.changes?.customer_tag
  ) {
    return <Tag className="w-5 h-5" />;
  }
  if (activity.action_type === "update") {
    return <CheckCircle className="w-5 h-5" />;
  }
  return <Clock className="w-5 h-5" />;
};

export const getActivityColor = (activity: IActivity): string => {
  if (activity.status === "success") {
    if (activity.metadata?.paymentAmount) {
      return "text-green-600 bg-green-50 border-green-200";
    }
    if (activity.metadata?.newStatus) {
      return "text-blue-600 bg-blue-50 border-blue-200";
    }
    if (activity.metadata?.noteType) {
      return "text-purple-600 bg-purple-50 border-purple-200";
    }
    return "text-gray-600 bg-gray-50 border-gray-200";
  }
  return "text-red-600 bg-red-50 border-red-200";
};

export const getRoleBadgeColor = (role: string): string => {
  switch (role) {
    case "superadmin":
      return "bg-red-100 text-red-700";
    case "admin":
      return "bg-blue-100 text-blue-700";
    case "manager":
      return "bg-green-100 text-green-700";
    default:
      return "bg-gray-100 text-gray-700";
  }
};

export const formatKey = (key: string): string => {
  return key
    .replace(/_/g, " ")
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (str) => str.toUpperCase())
    .trim();
};

export const renderValue = (value: any, key?: string): React.ReactNode => {
  if (value === null) {
    return <span className="text-gray-400 italic">null</span>;
  }

  if (typeof value === "boolean") {
    return (
      <span className={value ? "text-green-600" : "text-red-600"}>
        {value ? "Yes" : "No"}
      </span>
    );
  }

  if (typeof value === "number") {
    if (key?.toLowerCase().includes("amount")) {
      return (
        <span className="font-medium text-green-600">
          ৳{value.toLocaleString()}
        </span>
      );
    }
    return <span className="font-medium">{value.toLocaleString()}</span>;
  }

  if (typeof value === "string") {
    return <span className="font-medium text-gray-900">{value}</span>;
  }

  if (typeof value === "object" && !Array.isArray(value)) {
    return (
      <div className="ml-4 mt-1 space-y-1">
        {Object.entries(value).map(([k, v]) => (
          <div key={k} className="text-xs">
            <span className="text-gray-500">{formatKey(k)}:</span>{" "}
            {renderValue(v, k)}
          </div>
        ))}
      </div>
    );
  }

  return <span className="text-gray-600">{String(value)}</span>;
};

export const renderActivityMetadata = (
  metadata: Record<string, any>
): React.ReactNode => {
  const renderStatusChange = () => {
    if (metadata.newStatus && metadata.oldStatus) {
      return (
        <div className="flex items-center gap-2 text-sm bg-blue-50 border border-blue-100 rounded px-3 py-2">
          <span className="text-gray-600">Status:</span>
          <span className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-xs font-medium">
            {metadata.oldStatus}
          </span>
          <ArrowRight className="w-4 h-4 text-blue-500" />
          <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-xs font-medium">
            {metadata.newStatus}
          </span>
        </div>
      );
    }
    return null;
  };

  const renderPaymentInfo = () => {
    if (metadata.paymentAmount && metadata.paymentMethod) {
      return (
        <div className="flex items-center gap-3 text-sm bg-green-50 border border-green-100 rounded px-3 py-2">
          <span className="text-gray-600">Payment:</span>
          <span className="font-semibold text-green-600">
            ৳{metadata.paymentAmount.toLocaleString()}
          </span>
          <span className="text-gray-500">via</span>
          <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded text-xs font-medium uppercase">
            {metadata.paymentMethod}
          </span>
        </div>
      );
    }
    return null;
  };

  const renderNoteInfo = () => {
    if (metadata.noteType && metadata.contentPreview) {
      return (
        <div className="text-sm bg-purple-50 border border-purple-100 rounded px-3 py-2">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-gray-600">Note Type:</span>
            <span className="px-2 py-0.5 bg-purple-100 text-purple-700 rounded text-xs font-medium">
              {metadata.noteDisplayName || formatKey(metadata.noteType)}
            </span>
          </div>
          <div className="text-gray-700 italic">
            "{metadata.contentPreview}"
          </div>
        </div>
      );
    }
    return null;
  };

  const renderChanges = () => {
    if (metadata.changes && typeof metadata.changes === "object") {
      return (
        <div className="space-y-2">
          {Object.entries(metadata.changes).map(
            ([field, change]: [string, any]) => {
              if (
                change &&
                typeof change === "object" &&
                "from" in change &&
                "to" in change
              ) {
                return (
                  <div
                    key={field}
                    className="flex items-center gap-2 text-sm bg-amber-50 border border-amber-100 rounded px-3 py-2"
                  >
                    <span className="text-gray-600">{formatKey(field)}:</span>
                    <span className="text-gray-500 text-xs">
                      {change.from === null
                        ? "none"
                        : String(change.from).slice(0, 8) + "..."}
                    </span>
                    <ArrowRight className="w-3 h-3 text-amber-500" />
                    <span className="text-gray-700 text-xs font-medium">
                      {String(change.to).slice(0, 8)}...
                    </span>
                  </div>
                );
              }
              return null;
            }
          )}
        </div>
      );
    }
    return null;
  };

  const renderAutoPaymentInfo = () => {
    if (metadata.autoPaymentTrigger && metadata.oldDueAmount !== undefined) {
      return (
        <div className="text-sm bg-emerald-50 border border-emerald-100 rounded px-3 py-2">
          <div className="flex items-center gap-2 mb-1">
            <Info className="w-4 h-4 text-emerald-600" />
            <span className="font-medium text-emerald-700">
              Auto Payment Triggered
            </span>
          </div>
          <div className="ml-6 space-y-1 text-xs text-gray-600">
            <div>Cleared: ৳{metadata.oldDueAmount.toLocaleString()}</div>
            <div>New Due: ৳{metadata.newDueAmount?.toLocaleString() || 0}</div>
            <div>
              Status:{" "}
              <span className="font-medium text-emerald-600">
                {metadata.paymentStatus}
              </span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  const renderGenericMetadata = () => {
    const specialKeys = [
      "orderId",
      "noteId",
      "noteType",
      "contentPreview",
      "noteDisplayName",
      "paymentAmount",
      "paymentMethod",
      "newStatus",
      "oldStatus",
      "changes",
      "client_info",
      "autoPaymentTrigger",
      "oldDueAmount",
      "newDueAmount",
      "paymentStatus",
      "timestampsUpdated",
      "orderStatus",
      "contentLength",
    ];

    const remainingEntries = Object.entries(metadata).filter(
      ([key]) => !specialKeys.includes(key)
    );

    if (remainingEntries.length === 0) {
      return null;
    }

    return (
      <div className="mt-2 space-y-1">
        {remainingEntries.map(([key, value]) => (
          <div key={key} className="text-sm flex items-start gap-2">
            <span className="text-gray-500 min-w-[120px]">
              {formatKey(key)}:
            </span>
            <div className="flex-1">{renderValue(value, key)}</div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-2 mt-3">
      {renderStatusChange()}
      {renderPaymentInfo()}
      {renderNoteInfo()}
      {renderChanges()}
      {renderAutoPaymentInfo()}
      {renderGenericMetadata()}

      {metadata.update_reason && (
        <div className="text-xs text-gray-500 italic mt-2">
          Reason: {metadata.update_reason}
        </div>
      )}
    </div>
  );
};
