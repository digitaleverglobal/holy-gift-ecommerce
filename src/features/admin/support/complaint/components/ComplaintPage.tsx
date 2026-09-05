"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { AlertTriangle, MessageSquare, Users, BarChart3 } from "lucide-react";
import { ComplaintTicketsTab } from "./ComplaintTicketsTab";
import { FCRTab } from "./FCRTab";
import { ComplaintTeamsTab } from "./ComplaintTeamsTab";
import { ComplaintDashboardTab } from "./ComplaintDashboardTab";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { useUserPermissionsStore } from "@/store/user-permission-store";
import { useSession } from "next-auth/react";

import type {
  ComplaintFilters,
  ComplaintListResponse,
} from "../types/complaint.types";

interface ComplaintPageProps {
  initialParams: ComplaintFilters;
}

export default function ComplaintPage({ initialParams }: ComplaintPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = useSession();
  const { permissionsMap } = useUserPermissionsStore();

  const canSeeAll =
    session?.user?.role === "superadmin" ||
    session?.user?.role === "masteradmin";
  const hasAnyPermission = (permissions: string[]) =>
    canSeeAll || permissions.some((permission) => permissionsMap[permission]);

  const visibleTabs = [
    {
      value: "complaints",
      visible: hasAnyPermission([
        PERMISSIONS.COMPLAINT.VIEW,
        PERMISSIONS.COMPLAINT.VIEW_OWN,
        PERMISSIONS.COMPLAINT.VIEW_ALL,
      ]),
    },
    {
      value: "fcr",
      visible: hasAnyPermission(Object.values(PERMISSIONS.FCR)),
    },
    {
      value: "teams",
      visible: hasAnyPermission(Object.values(PERMISSIONS.COMPLAINT_TEAM)),
    },
    {
      value: "dashboard",
      visible: hasAnyPermission([
        PERMISSIONS.COMPLAINT.VIEW_REPORTS,
        PERMISSIONS.COMPLAINT_DASHBOARD.VIEW,
      ]),
    },
  ].filter((tab) => tab.visible);

  // Get active tab from URL or default to "complaints"
  const requestedTab = searchParams.get("tab") || "complaints";
  const activeTab = visibleTabs.some((tab) => tab.value === requestedTab)
    ? requestedTab
    : visibleTabs[0]?.value || "complaints";

  // Handle tab change with filter clearing
  const handleTabChange = (newTab: string) => {
    const params = new URLSearchParams(searchParams.toString());

    // Set the new tab
    params.set("tab", newTab);

    // Clear all filters and pagination when switching tabs
    params.delete("search");
    params.delete("status");
    params.delete("priority");
    params.delete("sla_priority");
    params.delete("team");
    params.delete("page");
    params.delete("escalation_level");
    params.delete("sla_breached");

    router.push(`?${params.toString()}`, { scroll: false });
  };

  return (
    <div className="mx-auto w-full min-w-0">
      <div className="space-y-4 sm:space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">
              Complaint Management System
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Manage customer complaints, FCR tickets, teams, and monitor SLA
              compliance.
            </p>
          </div>
        </div>

        {/* Tabs */}
        <Card className="min-w-0 overflow-hidden">
          <CardContent className="p-3 sm:p-5 lg:p-6">
            <Tabs
              value={activeTab}
              onValueChange={handleTabChange}
              className="w-full"
            >
              <TabsList className="grid h-auto min-h-10 w-full grid-flow-col auto-cols-fr gap-1 p-1">
                {visibleTabs.some((tab) => tab.value === "complaints") && (
                  <TabsTrigger
                    value="complaints"
                    className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 cursor-pointer py-2 sm:py-1 text-xs sm:text-sm"
                  >
                    <AlertTriangle className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                    <span>Complaints</span>
                  </TabsTrigger>
                )}
                {visibleTabs.some((tab) => tab.value === "fcr") && (
                  <TabsTrigger
                    value="fcr"
                    className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 cursor-pointer py-2 sm:py-1 text-xs sm:text-sm"
                  >
                    <MessageSquare className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                    <span>FCR</span>
                  </TabsTrigger>
                )}
                {visibleTabs.some((tab) => tab.value === "teams") && (
                  <TabsTrigger
                    value="teams"
                    className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 cursor-pointer py-2 sm:py-1 text-xs sm:text-sm"
                  >
                    <Users className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                    <span>Teams</span>
                  </TabsTrigger>
                )}
                {visibleTabs.some((tab) => tab.value === "dashboard") && (
                  <TabsTrigger
                    value="dashboard"
                    className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 cursor-pointer py-2 sm:py-1 text-xs sm:text-sm"
                  >
                    <BarChart3 className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                    <span>Dashboard</span>
                  </TabsTrigger>
                )}
              </TabsList>

              <div className="mt-4 min-w-0 sm:mt-6">
                {visibleTabs.some((tab) => tab.value === "complaints") && (
                  <TabsContent value="complaints" className="space-y-0">
                    <Suspense fallback={<div>Loading complaints...</div>}>
                      <ComplaintTicketsTab initialParams={initialParams} />
                    </Suspense>
                  </TabsContent>
                )}

                {visibleTabs.some((tab) => tab.value === "fcr") && (
                  <TabsContent value="fcr" className="space-y-0">
                    <Suspense fallback={<div>Loading FCR tickets...</div>}>
                      <FCRTab initialParams={initialParams} />
                    </Suspense>
                  </TabsContent>
                )}

                {visibleTabs.some((tab) => tab.value === "teams") && (
                  <TabsContent value="teams" className="space-y-0">
                    <Suspense fallback={<div>Loading teams...</div>}>
                      <ComplaintTeamsTab />
                    </Suspense>
                  </TabsContent>
                )}

                {visibleTabs.some((tab) => tab.value === "dashboard") && (
                  <TabsContent value="dashboard" className="space-y-0">
                    <Suspense fallback={<div>Loading dashboard...</div>}>
                      <ComplaintDashboardTab />
                    </Suspense>
                  </TabsContent>
                )}
              </div>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
