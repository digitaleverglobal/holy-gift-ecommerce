import { redirect } from "next/navigation";
import { getServerAuthSession } from "@/lib/authOptions";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import ApiSettings from "@/features/admin/api-settings/components/ApiSettings";

export default async function Page() {
  const session = await getServerAuthSession();
  if (session?.user?.role !== "superadmin") redirect("/admin/dashboard");
  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "API", href: "" },
        ]}
      />
      <ApiSettings />
    </div>
  );
}
