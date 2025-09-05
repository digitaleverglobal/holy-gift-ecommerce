import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import {
  getCancelReasons,
  getCustomerTags,
  getOrderSources,
  getOrderTags,
} from "@/features/admin/OrderSettings/lib/api/orderSettingsServer";
import SettingsPage from "@/features/admin/settings/components/SettingsPage";
import { getOrCreateTemplateSelection } from "@/features/admin/theme/lib/api/templateApiServer";
import React from "react";

const page = async () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "General Settings",
      href: "/admin/settings/general",
    },
  ];
  const templateSelection = getOrCreateTemplateSelection();
  const customerTagsResponse = getCustomerTags();
  const orderSourcesResponse = getOrderSources();
  const orderTagsResponse = getOrderTags();
  const cancelReasonsResponse = getCancelReasons();
  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <SettingsPage
        templateSelectionResponse={templateSelection}
        customerTagsResponse={customerTagsResponse}
        orderSourcesResponse={orderSourcesResponse}
        orderTagsResponse={orderTagsResponse}
        cancelReasonsResponse={cancelReasonsResponse}
      />
    </>
  );
};

export default page;
