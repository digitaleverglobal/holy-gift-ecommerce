import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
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
      <AccessWrapperNew
        permissionCode={PERMISSIONS.DAILY_LOSS_PROFIT.VIEW}
        loader={<div>Loading...</div>}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <DailyProfitLossPage />
      </AccessWrapperNew>
    </div>
  );
};

export default page;
