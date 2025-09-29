import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { OrderDetailsPage } from "@/features/admin/order-details/components/OrderDetailsPage";
import {
  fetchAllDropdownData,
  DropdownData,
} from "@/features/admin/order-details/lib";
import { IOrderDetailsResponse } from "@/features/admin/order-details/types/api-types";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import React from "react";

// Server-side function to fetch order details
async function fetchOrderDetails(
  orderId: string
): Promise<IOrderDetailsResponse> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
    const response = await fetch(`${baseUrl}/api/orders/${orderId}`, {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
      cache: "no-store", // Always fetch fresh data
    });

    if (!response.ok) {
      if (response.status === 404) {
        notFound();
      }
      throw new Error(`Failed to fetch order details: ${response.statusText}`);
    }

    const result = await response.json();

    if (!result.status || !result.data) {
      throw new Error(result.message || "Invalid response format");
    }

    return result.data;
  } catch (error) {
    console.error("Error fetching order details:", error);
    throw error;
  }
}

const page = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;

  try {
    // Fetch both dropdown data and order details server-side
    const [dropdownData, orderData] = await Promise.all([
      fetchAllDropdownData(),
      fetchOrderDetails(id),
    ]);

    const breadcrumbsItems = [
      { label: "Dashboard", href: "/admin/dashboard" },
      { label: "Orders", href: "/admin/orders/management" },
      { label: "Order Details", href: "" },
    ];

    return (
      <div>
        <Breadcrumbs items={breadcrumbsItems} />
        <OrderDetailsPage
          orderId={id}
          dropdownData={dropdownData}
          initialOrderData={orderData}
        />
      </div>
    );
  } catch (error) {
    console.error("Page error:", error);
    // You could return a custom error page here
    throw error;
  }
};

export default page;
