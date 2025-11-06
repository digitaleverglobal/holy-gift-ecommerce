// app/admin/layout.tsx
import React from "react";
import { Sidebar } from "@/components/Layout/Sidebar/Sidebar";
import { Topbar } from "@/components/Layout/Topbar/Topbar";
import "../../globals.css";
import { getServerAuthSession } from "@/lib/authOptions";

// Force dynamic rendering for all admin pages
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  return (
    <div className="flex h-screen bg-background no-scrollbar overflow-hidden">
      <div className="hidden md:flex flex-shrink-0">
        <Sidebar user={session.user} />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden bg-[url('https://res.cloudinary.com/dlhp1vm7x/image/upload/v1756536635/pattern_jjaesp.jpg')] bg-cover">
        <Topbar user={session.user} />

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto admin-main-content px-3 py-4 sm:px-6 sm:py-6 bg-white/80">
          <div className="max-w-full md:max-w-6xl lg:max-w-full mx-auto w-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
