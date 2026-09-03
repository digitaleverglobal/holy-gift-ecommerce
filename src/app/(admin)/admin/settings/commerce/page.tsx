import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import ConnectedStoresPage from "@/features/admin/integrations/components/ConnectedStoresPage";

export default function CommerceSettingsPage() {
  return (
    <div>
      <Breadcrumbs
        items={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "Commerce stores", href: "/admin/settings/commerce" },
        ]}
      />
      <ConnectedStoresPage />
    </div>
  );
}

