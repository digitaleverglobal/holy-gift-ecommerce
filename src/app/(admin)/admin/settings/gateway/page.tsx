import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import GatewayTableSkeleton from "@/features/admin/gateway/components/GatewayTableSkeleton";
import PaymentGatewayManager from "@/features/admin/gateway/components/PaymentGatewayManager";
import { getAllGateways } from "@/features/admin/gateway/lib/getGateway";
import { IPaymentGateway } from "@/features/admin/gateway/types/gatewayTypes";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";

export default async function Page() {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Gateway", href: "/admin/settings/gateway" },
  ];
  let gatewayData: IPaymentGateway[] = [];
  try {
    const res = await getAllGateways();
    gatewayData = res?.data || [];
  } catch (error) {
    gatewayData = [];
  }
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }

  return (
    <>
      <StrictUserPermissionsWrapper permission={PERMISSIONS.SETTINGS.GATEWAY}>
        <Breadcrumbs items={breadcrumbsItems} />

        <PaymentGatewayManager mockGateways={gatewayData} />
      </StrictUserPermissionsWrapper>
    </>
  );
}
