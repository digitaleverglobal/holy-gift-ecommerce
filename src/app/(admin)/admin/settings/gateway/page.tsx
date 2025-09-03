// import GatewayPage from "@/features/admin/gateway/components/GatewayPage";
// import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
// import { getAllGateways } from "@/features/admin/gateway/lib/getGateway";

// export default async function Page() {
//   const breadcrumbsItems = [
//     { label: "Dashboard", href: "/admin/dashboard" },
//     { label: "Gateway", href: "/admin/settings/gateway" },
//   ];
//   let gatewayData = [];
//   try {
//     const res = await getAllGateways();
//     gatewayData = res?.data?.gateways || [];
//   } catch (error) {
//     gatewayData = [];
//   }
//   return (
//     <div>
//       <Breadcrumbs items={breadcrumbsItems} />
//       <GatewayPage data={gatewayData} />
//     </div>
//   );
// }

import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import GatewayTable from "@/features/admin/gateway/components/GatewayPage";
import { getAllGateways } from "@/features/admin/gateway/lib/getGateway";
import { IPaymentGateway } from "@/features/admin/gateway/types/gatewayTypes";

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

  return (
    <div>
      <Breadcrumbs items={breadcrumbsItems} />
      <GatewayTable data={gatewayData} />
    </div>
  );
}
