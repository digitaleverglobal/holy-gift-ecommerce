import { cookies } from "next/headers";
import {
  EmployeePerformanceFilterParams,
  EmployeePerformanceResponse,
  EmployeePerformanceDetailResponse,
} from "../../types/employee-performance.types";

export async function getEmployeePerformanceServer(
  params?: EmployeePerformanceFilterParams
): Promise<EmployeePerformanceResponse> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const queryString = params
    ? "?" +
      Object.entries(params)
        .filter(([_, v]) => v !== undefined && v !== null && v !== "")
        .map(
          ([k, v]) =>
            `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`
        )
        .join("&")
    : "";

  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/employee-performance${queryString}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      throw new Error(
        `Failed to fetch employee performance: ${response.statusText}`
      );
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching employee performance:", error);
    throw error;
  }
}

export async function getEmployeePerformanceDetailServer(
  employeeId: string,
  params?: Pick<EmployeePerformanceFilterParams, "startDate" | "endDate">
): Promise<EmployeePerformanceDetailResponse> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const queryString = params
    ? "?" +
      Object.entries(params)
        .filter(([_, v]) => v !== undefined && v !== null && v !== "")
        .map(
          ([k, v]) =>
            `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`
        )
        .join("&")
    : "";

  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/employee-performance/${employeeId}${queryString}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      throw new Error(
        `Failed to fetch employee performance detail: ${response.statusText}`
      );
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching employee performance detail:", error);
    throw error;
  }
}
