import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import CreateOrderForm from "@/features/admin/orders/components/CreateOrderForm";

export default function CreateOrderPage() {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Orders", href: "/admin/order-management/orders/all-orders" },
    { label: "Create Order", href: "" },
  ];
  return (
    <div>
      <Breadcrumbs items={breadcrumbsItems} />
      <CreateOrderForm />
    </div>
  );
}
