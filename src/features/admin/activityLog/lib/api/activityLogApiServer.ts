"use server";
import { cookies } from "next/headers";

export interface ActivityLogResponse {
  success: boolean;
  data: {
    logs: Array<{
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
    }>;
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
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const queryParams = new URLSearchParams({
    entity_type: entityType,
    entity_id: entityId,
    page: page.toString(),
    limit: limit.toString(),
  });

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/activity-logs?${queryParams}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch activity logs");
  }

  return response.json();
};
