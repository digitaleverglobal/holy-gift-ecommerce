"use client";
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Loader2, History, RefreshCw } from "lucide-react";
import ActivityLogItem from "./ActivityLogItem";
import { fetchActivityLogs } from "../lib/api/activityLogClient";

interface ActivityLogProps {
  entityType: string;
  entityId: string;
  title?: string;
  className?: string;
}

interface ActivityLog {
  _id: string;
  user_id: {
    name: string;
    email: string;
  };
  action_type: string;
  entity_type: string;
  entity_id: string;
  description: string;
  status: string;
  created_at: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const ActivityLog: React.FC<ActivityLogProps> = ({
  entityType,
  entityId,
  title = "Activity Log",
  className = "",
}) => {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 5,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadLogs = async (page: number = 1, append: boolean = false) => {
    try {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      const response = await fetchActivityLogs(entityType, entityId, page, 5);

      if (response.success) {
        if (append) {
          setLogs((prev) => [...prev, ...response.data.logs]);
        } else {
          setLogs(response.data.logs);
        }
        setPagination(response.data.pagination);
        setError(null);
      } else {
        setError("Failed to load activity logs");
      }
    } catch (err) {
      setError("An error occurred while loading activity logs");
      console.error("Activity log error:", err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    if (entityType && entityId) {
      loadLogs(1, false);
    }
  }, [entityType, entityId]);

  const handleLoadMore = () => {
    const nextPage = pagination.page + 1;
    loadLogs(nextPage, true);
  };

  const handleRefresh = () => {
    loadLogs(1, false);
  };

  const hasMoreData = pagination.page < pagination.totalPages;

  if (loading) {
    return (
      <Card className={`w-full ${className}`}>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center space-x-2">
            <History className="h-5 w-5 text-blue-600" />
            <span>{title}</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
            <span className="ml-2 text-sm text-gray-600">
              Loading activity logs...
            </span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className={`w-full ${className}`}>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <History className="h-5 w-5 text-blue-600" />
              <span>{title}</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              className="flex items-center space-x-1"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Retry</span>
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-red-600 text-sm mb-2">{error}</p>
            <Button
              variant="outline"
              onClick={handleRefresh}
              className="text-sm"
            >
              Try Again
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`w-full mt-4 rounded pb-0 ${className}`}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <History className="h-5 w-5 text-blue-600" />
            <span>{title}</span>
            {pagination.total > 0 && (
              <Badge variant="secondary" className="ml-2">
                {pagination.total}{" "}
                {pagination.total === 1 ? "entry" : "entries"}
              </Badge>
            )}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            className="flex items-center space-x-1"
            disabled={loading || loadingMore}
          >
            <RefreshCw
              className={`h-4 w-4 ${
                loading || loadingMore ? "animate-spin" : ""
              }`}
            />
            <span>Refresh</span>
          </Button>
        </CardTitle>
      </CardHeader>

      <CardContent className="p-0">
        {logs.length === 0 ? (
          <div className="text-center py-8 px-6">
            <History className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 text-sm">No activity logs found</p>
            <p className="text-gray-400 text-xs mt-1">
              Activities will appear here when actions are performed
            </p>
          </div>
        ) : (
          <>
            <ScrollArea className="h-96">
              <div className="divide-y divide-gray-100">
                {logs.map((log) => (
                  <ActivityLogItem key={log._id} log={log} />
                ))}
              </div>
            </ScrollArea>

            {hasMoreData && (
              <div className="p-4 border-t border-gray-100 bg-gray-50 flex items-center justify-center">
                <Button
                  variant="outline"
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                  className="w-28 flex items-center justify-center space-x-2 bg-slate-600 text-white"
                >
                  {loadingMore ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Loading more...</span>
                    </>
                  ) : (
                    <span>
                      {/* Load More ({pagination.total - logs.length} remaining) */}
                      Load More
                    </span>
                  )}
                </Button>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default ActivityLog;
