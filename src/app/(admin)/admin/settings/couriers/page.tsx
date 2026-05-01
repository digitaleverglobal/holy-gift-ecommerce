import { Metadata } from "next";
import CourierSettingsPage from "@/features/admin/courier-credentials/components/CourierSettingsPage";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";

export const metadata: Metadata = {
  title: "Courier Settings | Admin Dashboard",
  description: "Configure courier credentials for fraud detection",
};

export default function Page() {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Settings", href: "/admin/settings" },
    { label: "Couriers", href: "/admin/settings/couriers" },
  ];

  return (
    <div>
      <Breadcrumbs items={breadcrumbsItems} />
      <CourierSettingsPage />
    </div>
  );
}
