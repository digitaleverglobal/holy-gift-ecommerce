"use client";

import { Suspense, use, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardHeader } from "@/components/ui/card";
import { Ticket, Tag } from "lucide-react";
import { SupportTicketsTab } from "./SupportTicketsTab";
import { SupportCategoriesTab } from "./SupportCategoriesTab";
import { SupportTicketsSummary } from "../types/supportType";

import {
  SupportCategoriesResponse,
  SupportCategorySummaryResponse,
} from "../lib/api/support-categories";
import {
  SupportTicketsResponse,
  SupportTicketsSummaryResponse,
} from "../lib/api/support-tickets";

export default function SupportPage({
  supportsResponse,
  supportSummaryResponse,
  supportCategoryResponse,
  supportCategorySummaryResponse,
}: {
  supportsResponse: Promise<SupportTicketsResponse>;
  supportSummaryResponse: Promise<SupportTicketsSummaryResponse>;
  supportCategoryResponse: Promise<SupportCategoriesResponse>;
  supportCategorySummaryResponse: Promise<SupportCategorySummaryResponse>;
}) {
  const [activeTab, setActiveTab] = useState("tickets");
  // const supports = use(supportsResponse);
  // const summary = use(summaryResponse);

  // const { supports, loading, error, refetch } = useSupports();
  // const { createSupport, loading: mutationLoading } = useSupportMutations();

  // if (loading || mutationLoading) return <div>Loading supports...</div>;
  // if (error) return <div>Error: {error}</div>;

  // const handleCreateSupport = async () => {
  //   try {
  //     await createSupport({
  //       title: "New Support Ticket",
  //       description: "Support description",
  //       priority: "medium",
  //     });
  //     refetch(); // Refresh the list after creating
  //   } catch (err) {
  //     console.error("Failed to create support:", err);
  //   }
  // };

  return (
    <div className="container mx-auto ">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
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
              onValueChange={setActiveTab}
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
                  <Suspense fallback={<div>Loading tickets...</div>}>
                    <SupportTicketsTab
                      supportResponse={supportsResponse}
                      supportSummaryResponse={supportSummaryResponse}
                    />
                  </Suspense>
                </TabsContent>

                <TabsContent value="categories" className="space-y-0">
                  {/* <SupportCategoriesTab
                    supportCategoryResponse={supportCategoryResponse}
                    supportCategorySummaryResponse={supportCategorySummaryResponse}
                  /> */}
                </TabsContent>
              </div>
            </Tabs>
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}
