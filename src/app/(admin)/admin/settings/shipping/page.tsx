import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { DeliveryChargeManager } from "@/features/admin/deliveryPartners/components/deliveryCharges/DeliveryChargeManager";
import { DeliveryPartnerManager } from "@/features/admin/deliveryPartners/components/DeliveryPartnerManager";
import DeliveryPartnersPageSkeleton from "@/features/admin/deliveryPartners/components/DeliveryPartnersPageSkeleton";
import { getDeliveryCharges } from "@/features/admin/deliveryPartners/lib/api/delivery-charge";
import { getDeliveryPartners } from "@/features/admin/deliveryPartners/lib/api/delivery-partner";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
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
  return (
    <>
      <StrictUserPermissionsWrapper
        permissionCode={PERMISSIONS.SETTINGS.COURIER}
        loader={<DeliveryPartnersPageSkeleton />}
      >
        <Breadcrumbs items={breadcrumbsItems} />

        <DeliveryPartnerManager
          deliveryPartners={deliveryPartners.data.delivery_partners}
        />
        <DeliveryChargeManager deliveryCharges={deliveryCharges.data} />
      </StrictUserPermissionsWrapper>
    </>
  );
};

export default page;
