// app/admin/layout.tsx
import React from "react";
import { Sidebar } from "@/components/Layout/Sidebar/Sidebar";
import { Topbar } from "@/components/Layout/Topbar/Topbar";
import "../../globals.css";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen bg-background no-scrollbar">
      <div className="hidden md:flex">
        <Sidebar />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <Topbar />

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto px-3 py-4 sm:px-6 sm:py-6">
          <div className="max-w-full md:max-w-6xl lg:max-w-full mx-auto w-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
