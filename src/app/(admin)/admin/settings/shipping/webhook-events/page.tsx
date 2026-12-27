import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { SteadfastWebhookEvents } from "@/features/admin/deliveryPartners/components/SteadfastWebhookEvents";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

const page = () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Delivery Settings", href: "/admin/settings/shipping" },
    {
      label: "Steadfast webhook events",
      href: "/admin/settings/shipping/webhook-events",
    },
  ];
  return (
    <StrictUserPermissionsWrapper permission={PERMISSIONS.ORDER.ALL}>
      <Breadcrumbs items={breadcrumbsItems} />
      <SteadfastWebhookEvents />
    </StrictUserPermissionsWrapper>
  );
};

export default page;
