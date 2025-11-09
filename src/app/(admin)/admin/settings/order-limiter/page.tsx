import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { getServerAuthSession } from "@/lib/authOptions";
import { OrderLimiterSettingsForm } from "@/features/admin/order-limit/components/OrderLimiterSettingsForm";
import { getOrderLimiterSettings } from "@/features/admin/order-limit/lib/orderLimiterApiServer";
import React from "react";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

const page = async () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Settings", href: "/admin/settings" },
    {
      label: "Order Limiter Settings",
      href: "/admin/settings/order-limiter",
    },
  ];

  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }

  let initialData = null;

  try {
    const response = await getOrderLimiterSettings();

    if (response.success && response.data) {
      initialData = response;
    }
  } catch (error) {
    console.error("Error fetching order limiter settings:", error);
    // Initialize with default data structure if server fetch fails
    initialData = {
      success: false,
      data: {
        enable_order_limiter: false,
        time_limit_minutes: 60,
        maximum_orders: 1,
        check_by_device_id: true,
        check_by_ip_address: false,
        check_by_phone_number: false,
        enable_success_rate_blocking: false,
        minimum_success_rate: 50,
        success_rate_failure_message:
          "Your order cannot be processed due to security concerns. Please contact customer support.",
        custom_message:
          "You are allowed to place maximum {max_orders} order(s) within {block_time} hours. Please try again later.",
      },
      message: "Failed to fetch settings, using defaults",
    };
  }

  return (
    <>
      <StrictUserPermissionsWrapper
        permission={PERMISSIONS.SETTINGS.ORDER_LIMITER}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <div className=" mx-auto ">
          <OrderLimiterSettingsForm initialData={initialData} />
        </div>
      </StrictUserPermissionsWrapper>
    </>
  );
};

export default page;
