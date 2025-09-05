import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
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
  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <SettingsPage templateSelectionResponse={templateSelection} />
    </>
  );
};

export default page;
