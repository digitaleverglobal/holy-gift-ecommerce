import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { redirect } from "next/navigation";
import { getServerAuthSession } from "@/lib/authOptions";
import SecuritySettingsPage from "@/features/admin/security-settings/components/SecuritySettingsPage";
import React from "react";

const page = async () => {
  const session = await getServerAuthSession();

  // Only masteradmin can access this page
  if (!session || session.user?.role !== "masteradmin") {
    redirect("/admin/dashboard");
  }

  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Security Settings", href: "/admin/settings/security" },
  ];

  return (
    <div>
      <Breadcrumbs items={breadcrumbsItems} />
      <SecuritySettingsPage />
    </div>
  );
};

export default page;
