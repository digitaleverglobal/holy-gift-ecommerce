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
      <section className="space-y-4">
        <div className="border-t pt-8">
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-2">
              Recent Activity
            </h2>
            <p className="text-sm text-gray-600">
              Track all changes and activities related to template selection
              settings
            </p>
          </div>

          <ActivityLog
            entityType="template-selection"
            entityId={templateSelection.data._id || ""}
            title="Template Selection Activity"
            className="shadow-sm"
          />
        </div>
      </section>
    </>
  );
};

export default page;
