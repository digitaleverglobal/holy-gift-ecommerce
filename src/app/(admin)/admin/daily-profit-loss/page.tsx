import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import DailyProfitLossPage from "@/features/admin/daily-profit-loss/components/ProfitLossPage";
import React from "react";

const page = () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Daily Profit & Loss", href: "/admin/daily-profit-loss" },
  ];
  return (
    <div>
      <Breadcrumbs items={breadcrumbsItems} />
      <DailyProfitLossPage />
    </div>
  );
};

export default page;
