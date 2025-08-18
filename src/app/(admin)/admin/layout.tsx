// app/admin/layout.tsx
import React from "react";
import { Sidebar } from "@/components/Layout/Sidebar/Sidebar";
import { Topbar } from "@/components/Layout/Topbar/Topbar";
import "../../globals.css";
import { getServerAuthSession } from "@/lib/authOptions";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerAuthSession();
  console.log("Session: ", session);
  return (
    <div className="flex h-screen bg-background no-scrollbar">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar */}
        <Topbar />

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
