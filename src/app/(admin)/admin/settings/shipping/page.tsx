import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import DeliveryPartnersPage from "@/features/admin/deliveryPartners/components/DeliveryPartnersPage";
import DeliveryPartnersPageSkeleton from "@/features/admin/deliveryPartners/components/DeliveryPartnersPageSkeleton";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import React from "react";

const page = async () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Shipping Settings",
      href: "/admin/settings/shipping",
    },
  ];
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  return (
    <>
      <AccessWrapper
        permissionCode={PERMISSIONS.SETTINGS.COURIER}
        user={session.user}
        loader={<DeliveryPartnersPageSkeleton />}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <DeliveryPartnersPage />
      </AccessWrapper>
    </>
  );
};

export default page;
