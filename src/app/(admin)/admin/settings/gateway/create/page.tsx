import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import ConfigureGatewayFormSkeleton from "@/features/admin/gateway/components/ConfigureGatewayFormSkeleton";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import React from "react";

const page = async () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Gateway", href: "/admin/settings/gateway" },
    { label: "Create", href: "" },
  ];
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
        {/* <ConfigureGatewayForm /> */}
      </AccessWrapperNew>
    </div>
  );
};

export default page;
