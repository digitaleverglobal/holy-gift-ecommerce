import { getServerAuthSession } from "@/lib/authOptions";
import { redirect } from "next/navigation";
import { getCustomerProfile } from "@/features/customer/profile/lib/api/profileServer";
import { ProfileView } from "@/features/customer/profile/components/ProfileView";

export default async function ProfilePage() {
  const session = await getServerAuthSession();

  // Check authentication
  if (!session?.user || session.user.role !== "customer") {
    redirect("/login");
  }

  try {
    // Fetch profile data server-side
    const profileResponse = await getCustomerProfile();

    if (!profileResponse.success || !profileResponse.data?.user) {
      return (
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <p className="text-gray-600">Failed to load profile</p>
          </div>
        </div>
      );
    }

    return <ProfileView profile={profileResponse.data.user} />;
  } catch (error) {
    console.error("Profile fetch error:", error);
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <p className="text-gray-600">Error loading profile</p>
        </div>
      </div>
    );
  }
}
