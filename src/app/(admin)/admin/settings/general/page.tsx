import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import ActivityLog from "@/features/admin/activityLog/components/ActivityLog";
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

      {/* Activity Log Section */}
      <ActivityLog
        entityType="template-selection"
        entityId={templateSelection.data._id || ""}
        title="Template Selection Activity"
        className="shadow-sm"
      />
    </>
  );
};

export default page;
