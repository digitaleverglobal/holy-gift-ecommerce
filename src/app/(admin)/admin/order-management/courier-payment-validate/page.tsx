import type { Metadata } from "next";

import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import CourierPaymentValidatePage from "@/features/admin/order-management/courier-payment-validate/components/CourierPaymentValidatePage";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

export const metadata: Metadata = {
  title: "Courier Payment Validate - Order Management",
};

export default function CourierPaymentValidationRoute() {
  return (
    <StrictUserPermissionsWrapper
      permission={PERMISSIONS.COURIER_PAYMENT_VALIDATE.VIEW}
    >
      <div className="space-y-6">
        <Breadcrumbs
          items={[
            { label: "Dashboard", href: "/admin/dashboard" },
            { label: "Order Management", href: "/admin/order-management" },
            { label: "Courier Payment Validate", href: "" },
          ]}
        />
        <CourierPaymentValidatePage />
      </div>
    </StrictUserPermissionsWrapper>
  );
}
