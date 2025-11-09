"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardHeader } from "@/components/ui/card";
import { Ticket, Tag } from "lucide-react";
import { SupportTicketsTab } from "./SupportTicketsTab";

import { SupportCategoriesTab } from "./category/SupportCategoriesTab";
import {
  SupportTicketsPartialResponse,
  SupportTicketsSummaryResponse,
} from "../types/supportType";
import {
  SupportCategoriesPartialResponse,
  SupportCategorySummaryResponse,
} from "../types/supportCategoryTypes";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "../../permission/lib/constants";

export default function SupportPage({
  supportsResponse,
  supportSummaryResponse,
  supportCategoryResponse,
  supportCategorySummaryResponse,
}: {
  supportsResponse: SupportTicketsPartialResponse;
  supportSummaryResponse: Promise<SupportTicketsSummaryResponse>;
  supportCategoryResponse: SupportCategoriesPartialResponse;
  supportCategorySummaryResponse: Promise<SupportCategorySummaryResponse>;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Get active tab from URL or default to "tickets"
  const activeTab = searchParams.get("tab") || "tickets";

  // Handle tab change with filter clearing
  const handleTabChange = (newTab: string) => {
    const params = new URLSearchParams(searchParams.toString());

    // Set the new tab
    params.set("tab", newTab);

    // Clear all filters and pagination when switching tabs
    params.delete("search");
    params.delete("status");
    params.delete("priority");
    params.delete("category");
    params.delete("page");
    params.delete("assigned_to");

    router.push(`?${params.toString()}`, { scroll: false });
  };

  return (
    <div className=" mx-auto ">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Support Management
            </h1>
            <p className="text-muted-foreground">
              Manage customer support tickets and organize categories
              effectively.
            </p>
          </div>
        </div>

        {/* Tabs */}
        <Card>
          <CardHeader className="pb-3">
            <Tabs
              value={activeTab}
              onValueChange={handleTabChange}
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-2 lg:w-[400px]">
                <TabsTrigger
                  value="tickets"
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <Ticket className="h-4 w-4" />
                  Support Tickets
                </TabsTrigger>
                <TabsTrigger
                  value="categories"
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <Tag className="h-4 w-4" />
                  Categories
                </TabsTrigger>
              </TabsList>

              <div className="mt-6">
                <TabsContent value="tickets" className="space-y-0">
                  <StrictUserPermissionsWrapper
                    permission={PERMISSIONS.SUPPORT.MANAGE}
                  >
                    <Suspense fallback={<div>Loading tickets...</div>}>
                      <SupportTicketsTab
                        supportResponse={supportsResponse}
                        supportSummaryResponse={supportSummaryResponse}
                      />
                    </Suspense>
                  </StrictUserPermissionsWrapper>
                </TabsContent>

                <TabsContent value="categories" className="space-y-0">
                  <StrictUserPermissionsWrapper
                    permission={PERMISSIONS.SUPPORT.MANAGE}
                  >
                    <SupportCategoriesTab
                      supportCategoryResponse={supportCategoryResponse}
                      supportCategorySummaryResponse={
                        supportCategorySummaryResponse
                      }
                    />
                  </StrictUserPermissionsWrapper>
                </TabsContent>
              </div>
            </Tabs>
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}
