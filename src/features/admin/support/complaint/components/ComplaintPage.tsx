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

import type { ComplaintFilters, ComplaintListResponse } from "../types/complaint.types";

interface ComplaintPageProps {
  initialParams: ComplaintFilters;
}

export default function ComplaintPage({
  initialParams,
}: ComplaintPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Get active tab from URL or default to "complaints"
  const activeTab = searchParams.get("tab") || "complaints";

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
              Manage customer complaints, FCR tickets, teams, and monitor SLA compliance.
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
              <TabsList className="grid h-auto min-h-10 w-full grid-cols-2 gap-1 p-1 sm:grid-cols-4">
                <TabsTrigger
                  value="complaints"
                  className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 cursor-pointer py-2 sm:py-1 text-xs sm:text-sm"
                >
                  <AlertTriangle className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                  <span>Complaints</span>
                </TabsTrigger>
                <TabsTrigger
                  value="fcr"
                  className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 cursor-pointer py-2 sm:py-1 text-xs sm:text-sm"
                >
                  <MessageSquare className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                  <span>FCR</span>
                </TabsTrigger>
                <TabsTrigger
                  value="teams"
                  className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 cursor-pointer py-2 sm:py-1 text-xs sm:text-sm"
                >
                  <Users className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                  <span>Teams</span>
                </TabsTrigger>
                <TabsTrigger
                  value="dashboard"
                  className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 cursor-pointer py-2 sm:py-1 text-xs sm:text-sm"
                >
                  <BarChart3 className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                  <span>Dashboard</span>
                </TabsTrigger>
              </TabsList>

              <div className="mt-4 min-w-0 sm:mt-6">
                <TabsContent value="complaints" className="space-y-0">
                  <Suspense fallback={<div>Loading complaints...</div>}>
                    <ComplaintTicketsTab initialParams={initialParams} />
                  </Suspense>
                </TabsContent>

                <TabsContent value="fcr" className="space-y-0">
                  <Suspense fallback={<div>Loading FCR tickets...</div>}>
                    <FCRTab initialParams={initialParams} />
                  </Suspense>
                </TabsContent>

                <TabsContent value="teams" className="space-y-0">
                  <Suspense fallback={<div>Loading teams...</div>}>
                    <ComplaintTeamsTab />
                  </Suspense>
                </TabsContent>

                <TabsContent value="dashboard" className="space-y-0">
                  <Suspense fallback={<div>Loading dashboard...</div>}>
                    <ComplaintDashboardTab />
                  </Suspense>
                </TabsContent>
              </div>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
