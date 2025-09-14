import React from "react";
import TemplateSelectionForm from "./TemplateSelectionForm";
import ActivityLog from "../../activityLog/components/ActivityLog";
import { ITemplateSelectionResponse } from "../types/templateSelection.type";

const TemplateSettings = async ({
  templateSelectionResponse,
}: {
  templateSelectionResponse: Promise<ITemplateSelectionResponse>;
}) => {
  const templateSelection = await templateSelectionResponse;
  return (
    <div className="space-y-6">
      <TemplateSelectionForm templateSelection={templateSelection.data} />
      <ActivityLog
        entityType="template-selection"
        entityId={templateSelection.data._id || ""}
        title="Template Selection Activity"
        className="shadow-sm"
      />
    </div>
  );
};

export default TemplateSettings;
