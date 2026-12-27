import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { DeliveryChargeManager } from "@/features/admin/deliveryPartners/components/deliveryCharges/DeliveryChargeManager";
import { DeliveryPartnerManager } from "@/features/admin/deliveryPartners/components/DeliveryPartnerManager";
import DeliveryPartnersPageSkeleton from "@/features/admin/deliveryPartners/components/DeliveryPartnersPageSkeleton";
import { getDeliveryCharges } from "@/features/admin/deliveryPartners/lib/api/delivery-charge";
import { getDeliveryPartners } from "@/features/admin/deliveryPartners/lib/api/delivery-partner";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import React from "react";

const page = async () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Delivery Settings",
      href: "/admin/settings/shipping",
    },
  ];
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  const deliveryPartners = await getDeliveryPartners();
  const deliveryCharges = await getDeliveryCharges();
  // Built on the server: BASE_URL is not exposed to the browser.
  const baseUrl = process.env.BASE_URL?.trim().replace(/\/+$/, "");
  const webhookUrls = {
    "Steadfast Delivery": baseUrl ? `${baseUrl}/api/webhook/steadfast` : "",
    Pathao: baseUrl ? `${baseUrl}/api/webhook/pathao` : "",
  };
  return (
    <>
      <StrictUserPermissionsWrapper permission={PERMISSIONS.SETTINGS.COURIER}>
        <Breadcrumbs items={breadcrumbsItems} />

        <div className="flex justify-end px-4 pt-4">
          <Link
            href="/admin/settings/shipping/webhook-events"
            className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            View Steadfast webhook events
          </Link>
        </div>
        <DeliveryPartnerManager
          deliveryPartners={deliveryPartners.data.delivery_partners}
          webhookUrls={webhookUrls}
        />
        <DeliveryChargeManager deliveryCharges={deliveryCharges.data} />
      </StrictUserPermissionsWrapper>
    </>
  );
};

export default page;
