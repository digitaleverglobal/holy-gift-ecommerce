import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import ConfigureGatewayFormSkeleton from "@/features/admin/gateway/components/ConfigureGatewayFormSkeleton";
import EditGatewayForm from "@/features/admin/gateway/components/EditGatewayForm";
import { getGatewayById } from "@/features/admin/gateway/lib/getGateway";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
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
      <AccessWrapperNew
        permissionCode={PERMISSIONS.SETTINGS.GATEWAY}
        loader={<ConfigureGatewayFormSkeleton />}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <EditGatewayForm gateway={gatewayData} />
      </AccessWrapperNew>
    </div>
  );
};

export default page;
