// app/admin/layout.tsx
import React from "react";
import { Sidebar } from "@/components/Layout/Sidebar/Sidebar";
import { Topbar } from "@/components/Layout/Topbar/Topbar";
import { EmployeeTimeTracker } from "@/features/admin/hr/components/EmployeeTimeTracker";
import "../../globals.css";
import { getServerAuthSession } from "@/lib/authOptions";
import { getUserPermissions } from "@/features/admin/dashboard/actions/userPermissions";
import { UserPermissionsSetter } from "@/components/UserPermissionsSetter";
import { getCachedSiteConfig } from "@/features/admin/content-management/lib/api/navbar-server";
import { EchoReachSettingsModel } from "@/features/admin/ivr/schema/echoReachSettings.schema";
import { connectToDatabase } from "@/database/db";

// Force dynamic rendering for all admin pages
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerAuthSession();
  if (!session?.user || !session.user.email) {
    return <div className="p-4">Unauthorized</div>;
  }
  const userPermissions: string[] = await getUserPermissions(
    session.user.email,
  ).then((permission) => {
    if (permission.length > 0) {
      return permission.map((p) => p.permission_code);
    } else {
      return [];
    }
  });

  // Determine active IVR provider to control sidebar visibility
  let hideIVRDashboard = false;
  try {
    await connectToDatabase();
    const echoReachSettings = await EchoReachSettingsModel.getCurrentSettings();
    hideIVRDashboard = echoReachSettings.enabled;
  } catch {
    // Non-critical — keep showing dashboard if check fails
  }

  // Fetch site config
  const siteConfigResponse = await getCachedSiteConfig();
  const siteConfig =
    siteConfigResponse?.status && siteConfigResponse?.data?.site_config
      ? siteConfigResponse.data.site_config
      : null;

  return (
    <div className="flex h-screen bg-background no-scrollbar overflow-hidden">
      <UserPermissionsSetter permissions={userPermissions} />
      <div className="hidden md:flex flex-shrink-0">
        <Sidebar
          user={session.user}
          siteConfig={siteConfig}
          hideIVRDashboard={hideIVRDashboard}
        />
      </div>

      {/* Main Content */}
      {/* <div className="flex-1 flex flex-col overflow-hidden bg-[url('https://res.cloudinary.com/dlhp1vm7x/image/upload/v1756536635/pattern_jjaesp.jpg')] bg-cover"> */}
      <div className="flex-1 flex flex-col overflow-hidden bg-[#F1F3E0]  bg-cover">
        <Topbar
          user={session.user}
          siteConfig={siteConfig}
          hideIVRDashboard={hideIVRDashboard}
        />

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto admin-main-content px-3 py-4 sm:px-6 sm:py-6 bg-white/80">
          <div className="max-w-full md:max-w-6xl lg:max-w-full mx-auto w-full">
            {children}
          </div>
        </main>
      </div>

      {/* Employee Time Tracker Widget */}
      <EmployeeTimeTracker />
    </div>
  );
}
