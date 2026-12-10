/**
 * ═══════════════════════════════════════════════════════════════
 * SERVER-SIDE API FUNCTIONS FOR COMPLAINT SYSTEM
 * ═══════════════════════════════════════════════════════════════
 */

import type {
  ComplaintListResponse,
  ComplaintFilters,
} from "../../types/complaint.types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";

/**
 * Fetch complaints on the server side (for SSR)
 */
export async function getComplaintsServer(
  filters: ComplaintFilters = {},
): Promise<ComplaintListResponse> {
  const params = new URLSearchParams();

  if (filters.search) params.set("search", filters.search);
  if (filters.status) params.set("status", filters.status);
  if (filters.priority) params.set("priority", filters.priority);
  if (filters.sla_priority) params.set("sla_priority", filters.sla_priority);
  if (filters.ticket_type) params.set("ticket_type", filters.ticket_type);
  if (filters.team) params.set("team", filters.team);
  if (filters.escalation_level !== undefined)
    params.set("escalation_level", filters.escalation_level.toString());
  if (filters.sla_breached !== undefined)
    params.set("sla_breached", filters.sla_breached.toString());
  if (filters.page) params.set("page", filters.page.toString());
  if (filters.limit) params.set("limit", filters.limit.toString());
  if (filters.sort) params.set("sort", filters.sort);
  if (filters.order) params.set("order", filters.order);

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://kafelamart.com";
  const response = await fetch(
    `${baseUrl}/api/admin/complaints?${params.toString()}`,
    {
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
      },
    },
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to fetch complaints");
  }

  return response.json();
}

/**
 * Fetch FCR tickets on the server side (for SSR)
 */
export async function getFCRTicketsServer(
  filters: ComplaintFilters = {},
): Promise<ComplaintListResponse> {
  const params = new URLSearchParams();

  // Always filter for FCR tickets
  params.set("ticket_type", "fcr");

  if (filters.search) params.set("search", filters.search);
  if (filters.status) params.set("status", filters.status);
  if (filters.priority) params.set("priority", filters.priority);
  if (filters.page) params.set("page", filters.page.toString());
  if (filters.limit) params.set("limit", filters.limit.toString());
  if (filters.sort) params.set("sort", filters.sort);
  if (filters.order) params.set("order", filters.order);

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://kafelamart.com";
  const response = await fetch(
    `${baseUrl}/api/admin/fcr?${params.toString()}`,
    {
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
      },
    },
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to fetch FCR tickets");
  }

  return response.json();
}

/**
 * Fetch complaint teams on the server side (for SSR)
 */
export async function getComplaintTeamsServer() {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://kafelamart.com";
  const response = await fetch(`${baseUrl}/api/admin/complaint-teams`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Failed to fetch complaint teams");
  }

  const result = await response.json();
  return result.data;
}

/**
 * Fetch dashboard overview on the server side (for SSR)
 */
export async function getDashboardOverviewServer(
  dateRange?: string,
  startDate?: string,
  endDate?: string,
) {
  const params = new URLSearchParams();

  if (dateRange) params.set("date_range", dateRange);
  if (startDate) params.set("start_date", startDate);
  if (endDate) params.set("end_date", endDate);

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://kafelamart.com";
  const response = await fetch(
    `${baseUrl}/api/admin/complaints/dashboard?${params.toString()}`,
    {
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new Error("Failed to fetch dashboard overview");
  }

  return response.json();
}
