import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { getServerAuthSession } from "@/lib/authOptions";
import { ProfileSettingsContainer } from "@/features/admin/profile/components/ProfileSettingsContainer";
import { redirect } from "next/navigation";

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

  return (
    <div className="">
      <Breadcrumbs items={breadcrumbsItems} />
      <ProfileSettingsContainer user={session.user} />
    </div>
  );
}
