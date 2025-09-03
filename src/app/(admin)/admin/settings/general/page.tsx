import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import TemplateSelectionForm from "@/features/admin/theme/components/TemplateSelectionForm";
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
  const templateSelection = await getOrCreateTemplateSelection();
  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <TemplateSelectionForm templateSelection={templateSelection.data} />
    </>
  );
};

export default page;
