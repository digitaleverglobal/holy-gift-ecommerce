import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { getServerAuthSession } from "@/lib/authOptions";
import { ProfileSettingsContainer } from "@/features/admin/profile/components/ProfileSettingsContainer";
import { redirect } from "next/navigation";
import { getProfileServer } from "@/features/admin/profile/lib/getProfileServer";

export default async function ProfilePage() {
  const session = await getServerAuthSession();

  if (!session?.user) {
    redirect("/admin/login");
  }

  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "Profile Settings",
      href: "/admin/profile",
    },
  ];
  const response = await getProfileServer();

  return (
    <div className="">
      <Breadcrumbs items={breadcrumbsItems} />
      <ProfileSettingsContainer profile={response.data} />
    </div>
  );
}
