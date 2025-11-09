import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import ConfigureGatewayFormSkeleton from "@/features/admin/gateway/components/ConfigureGatewayFormSkeleton";
import { getGatewayById } from "@/features/admin/gateway/lib/getGateway";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import React from "react";

const page = async ({ params }: { params: Promise<{ id: string }> }) => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Gateway", href: "/admin/settings/gateway" },
    { label: "Edit", href: "" },
  ];

  const { id } = await params; // You can use the id parameter as needed
  let gatewayData;
  try {
    const res = await getGatewayById(id);
    gatewayData = res?.data;
  } catch (error) {
    gatewayData = {};
  }
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  return (
    <div>
      <StrictUserPermissionsWrapper permission={PERMISSIONS.SETTINGS.GATEWAY}>
        <Breadcrumbs items={breadcrumbsItems} />
        {/* <EditGatewayForm gateway={gatewayData} /> */}
      </StrictUserPermissionsWrapper>
    </div>
  );
};

export default page;
