import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { OrderAutoAssignPage } from "@/features/admin/order-auto-assign/components/OrderAutoAssignPage";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

const page = () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Order Management", href: "/admin/order-management" },
    { label: "Auto Assign", href: "/admin/order-management/auto-assign" },
  ];

  return (
    <StrictUserPermissionsWrapper
      permission={PERMISSIONS.SETTINGS.ORDER_AUTO_ASSIGN}
    >
      <Breadcrumbs items={breadcrumbsItems} />
      <OrderAutoAssignPage />
    </StrictUserPermissionsWrapper>
  );
};

export default page;
