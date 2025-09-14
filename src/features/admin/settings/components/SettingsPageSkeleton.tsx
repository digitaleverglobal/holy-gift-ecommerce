"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function SettingsPageSkeleton() {
  return (
    <div className="container mx-auto p-6">
      <Tabs defaultValue="template">
        <TabsList className="grid w-full grid-cols-2 max-w-sm">
          <TabsTrigger value="template">
            <Skeleton className="h-4 w-4 mr-2" />
            <Skeleton className="h-4 w-24" />
          </TabsTrigger>
          <TabsTrigger value="order">
            <Skeleton className="h-4 w-4 mr-2" />
            <Skeleton className="h-4 w-24" />
          </TabsTrigger>
        </TabsList>

        {/* Template Settings Skeleton */}
        <div className="mt-2">
          <div className="space-y-6">
            {/* Template Selection Form Skeleton */}
            <div className="space-y-4">
              <Skeleton className="h-8 w-48" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-10 w-full" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-10 w-full" />
                </div>
              </div>
              <Skeleton className="h-10 w-32" />
            </div>

            {/* Activity Log Skeleton */}
            <div className="space-y-4">
              <Skeleton className="h-6 w-40" />
              <div className="rounded-md border">
                <div className="p-4 space-y-4">
                  {Array.from({ length: 3 }).map((_, index) => (
                    <div key={index} className="flex items-center gap-4">
                      <Skeleton className="h-4 w-4" />
                      <div className="space-y-2 flex-1">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-3 w-1/2" />
                      </div>
                      <Skeleton className="h-4 w-24" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </Tabs>
    </div>
  );
}
