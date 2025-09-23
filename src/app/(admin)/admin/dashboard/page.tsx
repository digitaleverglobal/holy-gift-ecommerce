import DashboardOverview from "@/features/admin/dashboard/DashboardOverview";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import React from "react";

const page = () => {
  return (
    <>
      <AccessWrapperNew permissionCode={PERMISSIONS.DASHBOARD.VIEW}>
        <DashboardOverview />
      </AccessWrapperNew>
    </>
  );
};

export default page;
