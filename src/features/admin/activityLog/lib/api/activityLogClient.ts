// Using native fetch instead of axios instance to keep requests simple and
// ensure credentials are included when calling the backend URL.
export interface ActivityLog {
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

export interface ActivityLogResponse {
  success: boolean;
  data: {
    logs: ActivityLog[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

export const fetchActivityLogs = async (
  entityType: string,
  entityId: string,
  page: number = 1,
  limit: number = 5
): Promise<ActivityLogResponse> => {
  const queryParams = new URLSearchParams({
    entity_type: entityType,
    entity_id: entityId,
    page: page.toString(),
    limit: limit.toString(),
  });

  const url = `/api/admin/activity-logs?${queryParams.toString()}`;
  const res = await fetch(url, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  const json = await res.json();
  if (!res.ok)
    throw new Error(
      json?.error?.message || json?.message || "Failed to fetch activity logs"
    );
  return json as ActivityLogResponse;
};
