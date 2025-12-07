import { Skeleton } from "@/components/ui/skeleton";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export function OrderManagementSkeleton() {
  return (
    <div className="space-y-4">
      {/* Filter Accordion Skeleton */}
      <Accordion
        type="single"
        collapsible
        className="w-full space-y-2 border-1 rounded-lg mb-2 bg-white/60"
      >
        <AccordionItem value="filters" className="border rounded-lg">
          <AccordionTrigger className="text-left pr-4 bg-gradient-to-b rounded-none from-white to-amber-50">
            <div className="flex items-start gap-3 w-full">
              <Skeleton className="h-5 w-32" />
            </div>
          </AccordionTrigger>
          <AccordionContent className="border-t pt-2 pb-4 px-4">
            <div className="grid grid-cols-4 gap-3 mb-4">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      {/* Order Status Buttons Skeleton */}
      <div className="flex flex-wrap gap-2 w-full mb-4">
        {[...Array(10)].map((_, i) => (
          <Skeleton key={i} className="h-9 w-24 rounded-md" />
        ))}
      </div>

      {/* Table Skeleton */}
      <div className="rounded-md border bg-white">
        {/* Table Header */}
        <div className="border-b bg-muted/50">
          <div className="flex items-center gap-4 p-4">
            <Skeleton className="h-4 w-4" />
            <Skeleton className="h-4 w-full max-w-[200px]" />
          </div>
        </div>

        {/* Search and Actions Bar */}
        <div className="flex items-center justify-between p-4 border-b">
          <Skeleton className="h-10 w-64" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-10 w-32" />
          </div>
        </div>

        {/* Table Rows */}
        <div className="divide-y">
          {[...Array(10)].map((_, i) => (
            <div key={i} className="p-4">
              <div className="flex items-start gap-4">
                <Skeleton className="h-4 w-4 mt-1" />
                <div className="flex-1 space-y-3">
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-5 w-32" />
                    <Skeleton className="h-6 w-20 rounded-full" />
                  </div>
                  <div className="grid grid-cols-4 gap-4">
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-4 w-full" />
                    </div>
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-4 w-full" />
                    </div>
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-4 w-full" />
                    </div>
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-4 w-full" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Pagination Skeleton */}
        <div className="flex items-center justify-between p-4 border-t">
          <Skeleton className="h-4 w-48" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-10 w-10" />
            <Skeleton className="h-10 w-10" />
            <Skeleton className="h-10 w-10" />
            <Skeleton className="h-10 w-10" />
            <Skeleton className="h-10 w-24" />
          </div>
        </div>
      </div>
    </div>
  );
}
