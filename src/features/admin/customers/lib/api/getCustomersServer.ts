// getCustomerServer.ts
"use server";
import { cookies } from "next/headers";
import {
  CustomerQueryParams,
  CustomerResponse,
  CustomerSummaryResponse,
} from "../../types/customer";

export const getCustomers = async (
  params?: CustomerQueryParams
): Promise<CustomerResponse> => {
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

  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/customers${queryString}`,

    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },

      //   cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to fetch customers: ${response.statusText}`);
  }

  return response.json();
};

export const getCustomersSummary =
  async (): Promise<CustomerSummaryResponse> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/admin/customers?summary=true`,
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
      throw new Error(
        `Failed to fetch customer summary: ${response.statusText}`
      );
    }

    return response.json();
  };

// Get customer tags server-side
export const getCustomerTagsServer = async () => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/customer-tag`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      // cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to fetch customer tags: ${response.statusText}`);
  }

  return response.json();
};

// Get individual customer by ID server-side
export const getCustomerByIdServer = async (customerId: string) => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/customers/${customerId}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      // cache: "no-store",
    }
  );
  console.log(response);
  if (!response.ok) {
    throw new Error(`Failed to fetch customer: ${response.statusText}`);
  }

  return response.json();
};
