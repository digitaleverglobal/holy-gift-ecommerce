import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import GatewayTable from "@/features/admin/gateway/components/GatewayPage";
import GatewayTableSkeleton from "@/features/admin/gateway/components/GatewayTableSkeleton";
import PaymentGatewayManager from "@/features/admin/gateway/components/PaymentGatewayManager";
import { getAllGateways } from "@/features/admin/gateway/lib/getGateway";
import { IPaymentGateway } from "@/features/admin/gateway/types/gatewayTypes";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import Link from "next/link";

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
  console.log("Gateway Data: ", gatewayData);
  return (
    <>
      <AccessWrapper
        permissionCode={PERMISSIONS.SETTINGS.GATEWAY}
        user={session.user}
        loader={<GatewayTableSkeleton />}
      >
        <Breadcrumbs items={breadcrumbsItems} />

        {/* <GatewayTable data={gatewayData} /> */}
        <PaymentGatewayManager mockGateways={gatewayData} />
      </AccessWrapper>
    </>
  );
}
