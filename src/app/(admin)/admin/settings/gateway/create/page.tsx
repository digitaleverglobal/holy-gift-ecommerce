import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import ConfigureGatewayForm from "@/features/admin/gateway/components/ConfigureGatewayForm";
import ConfigureGatewayFormSkeleton from "@/features/admin/gateway/components/ConfigureGatewayFormSkeleton";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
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
      <AccessWrapper
        permissionCode={PERMISSIONS.SETTINGS.GATEWAY}
        user={session.user}
        loader={<ConfigureGatewayFormSkeleton />}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <ConfigureGatewayForm />
      </AccessWrapper>
    </div>
  );
};

export default page;
