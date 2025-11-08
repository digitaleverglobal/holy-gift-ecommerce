import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import CreateOrderForm from "@/features/admin/orders/components/CreateOrderForm";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

export default function CreateOrderPage() {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Orders", href: "/admin/order-management" },
    { label: "Create Order", href: "" },
  ];
  return (
    <StrictUserPermissionsWrapper permission={PERMISSIONS.ORDER.CREATE}>
      <Breadcrumbs items={breadcrumbsItems} />
      <CreateOrderForm />
    </StrictUserPermissionsWrapper>
  );
}
