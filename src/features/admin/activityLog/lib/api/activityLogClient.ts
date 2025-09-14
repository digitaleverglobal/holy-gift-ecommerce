import api from "@/lib/api";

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

  const response = await api.get(`/activity-logs?${queryParams}`);
  return response.data;
};
