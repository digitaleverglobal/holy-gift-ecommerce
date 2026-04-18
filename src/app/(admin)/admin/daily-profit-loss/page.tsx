import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import DailyProfitLossPage from "@/features/admin/daily-profit-loss/components/ProfitLossPage";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import React from "react";

const page = () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Daily Profit & Loss", href: "/admin/daily-profit-loss" },
  ];
  return (
    <div>
      <StrictUserPermissionsWrapper
        permission={PERMISSIONS.DAILY_LOSS_PROFIT.VIEW}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <DailyProfitLossPage />
      </StrictUserPermissionsWrapper>
    </div>
  );
};

export default page;
