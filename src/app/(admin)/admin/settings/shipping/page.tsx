import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { DeliveryChargeManager } from "@/features/admin/deliveryPartners/components/deliveryCharges/DeliveryChargeManager";
import { DeliveryPartnerManager } from "@/features/admin/deliveryPartners/components/DeliveryPartnerManager";
import DeliveryPartnersPage from "@/features/admin/deliveryPartners/components/DeliveryPartnersPage";
import DeliveryPartnersPageSkeleton from "@/features/admin/deliveryPartners/components/DeliveryPartnersPageSkeleton";
import { getDeliveryCharges } from "@/features/admin/deliveryPartners/lib/api/delivery-charge";
import { getDeliveryPartners } from "@/features/admin/deliveryPartners/lib/api/delivery-partner";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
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
  console.log("deliveryCharges:", deliveryCharges);
  return (
    <>
      <AccessWrapper
        permissionCode={PERMISSIONS.SETTINGS.COURIER}
        user={session.user}
        loader={<DeliveryPartnersPageSkeleton />}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        {/* <DeliveryPartnersPage /> */}
        <DeliveryPartnerManager
          deliveryPartners={deliveryPartners.data.delivery_partners}
        />
        <DeliveryChargeManager deliveryCharges={deliveryCharges.data} />
      </AccessWrapper>
    </>
  );
};

export default page;
