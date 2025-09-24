import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import SiteConfigForm from "@/features/admin/SiteSettings/components/SiteSettingsPage";
import React from "react";

const page = () => {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Site Settings", href: "/admin/settings/site" },
  ];
  return (
    <div>
      <Breadcrumbs items={breadcrumbsItems} />
      <SiteConfigForm />
    </div>
  );
};

export default page;
