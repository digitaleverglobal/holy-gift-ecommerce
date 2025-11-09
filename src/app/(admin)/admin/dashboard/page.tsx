import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import DashboardOverview from "@/features/admin/dashboard/DashboardOverview";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import React from "react";

const page = () => {
  return (
    <>
      {/* <AccessWrapperNew permissionCode={PERMISSIONS.DASHBOARD.VIEW}> */}
      <StrictUserPermissionsWrapper permission={PERMISSIONS.DASHBOARD.VIEW}>
        <DashboardOverview />
      </StrictUserPermissionsWrapper>
      {/* </AccessWrapperNew> */}
    </>
  );
};

export default page;
